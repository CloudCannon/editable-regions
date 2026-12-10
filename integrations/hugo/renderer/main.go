package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"path/filepath"
	"strings"
	"sync"
	"syscall/js"
	_ "time/tzdata"

	"github.com/fsnotify/fsnotify"
	"github.com/gohugoio/hugo/common/hmaps"
	"github.com/gohugoio/hugo/config"
	"github.com/gohugoio/hugo/config/allconfig"
	"github.com/gohugoio/hugo/deps"
	"github.com/gohugoio/hugo/hugofs"
	"github.com/gohugoio/hugo/hugolib"
	"github.com/gohugoio/hugo/parser/metadecoders"
	"github.com/gohugoio/hugo/resources/page"
	"github.com/spf13/afero"
)

// dispatchView is the view renderBatch executes for each batch: the batch's
// requests arrive as template data (keyed by render id), and each request's
// partial renders with `page` bound through the execution context, keying
// every result with its request id for the browser to demultiplex.
const dispatchView = `{{- with .cc_requests -}}
  {{- /* cc_requests is a MAP keyed by render id, prepared on the Go side with
     Hugo's params preparation: it recurses into nested maps (not arrays),
     keeping case-insensitive Params semantics for props. Range order is
     key-sorted; the browser demuxes by id, not position. */ -}}
  {{- range $id, $req := . -}}
    {{- $partial := $req.partial -}}
    {{- /* templates.Exists matches exact paths: Hugo registers legacy
       partials/ files under both partials/ and _partials/, but files in
       _partials/ (Hugo 0.146+) only under _partials/. */ -}}
    {{- $found := false -}}
    {{- range $dir := slice "_partials" "partials" -}}
      {{- $found = or $found (templates.Exists (printf "%s/%s" $dir $partial)) -}}
      {{- $found = or $found (templates.Exists (printf "%s/%s.html" $dir $partial)) -}}
      {{- $found = or $found (templates.Exists (printf "%s/%s.htm" $dir $partial)) -}}
    {{- end -}}
    {{- if not $found -}}
      <div data-cc-render="{{ $id }}"><cc-missing-partial data-name="{{ $partial }}"></cc-missing-partial></div>
    {{- else -}}
      <div data-cc-render="{{ $id }}">{{- $result := try (partial $partial $req.props) -}}
      {{- if $result.Err -}}
        <cc-failed-partial data-name="{{ $partial }}" data-message="{{ $result.Err }}"></cc-failed-partial>
      {{- else -}}
        {{- $result.Value -}}
      {{- end -}}</div>
    {{- end -}}
  {{- end -}}
{{- end -}}`

const dispatchViewPath = "/_default/__cc-dispatch.html"

type editorSiteBuilder struct {
	Cfg          *allconfig.Configs
	Afs          afero.Fs
	Fs           *hugofs.Fs
	Sites        *hugolib.HugoSites
	changedFiles []string
	removedFiles []string
	// needsFullRebuild forces the next build to be a full rebuild (no change
	// events), used to recover from a failed build without replaying events.
	needsFullRebuild bool
}

func editorFlags() config.Provider {
	flags := config.New()
	flags.Set("disableKinds", []string{"taxonomy", "term", "RSS", "sitemap", "robotsTXT", "404"})
	flags.Set("cascade", []interface{}{
		map[string]interface{}{
			"build": map[string]interface{}{"render": "link"},
		},
	})
	return flags
}

func (builder *editorSiteBuilder) loadConfig() error {
	env := "production"
	if contents, err := builder.readFile("cc-env"); err == nil {
		env = strings.TrimSpace(contents)
	}
	cfg, err := allconfig.LoadConfig(allconfig.ConfigSourceDescriptor{
		Fs:          builder.Afs,
		Flags:       editorFlags(),
		ConfigDir:   "config",
		Environment: env,
		// Only mirrored modules (theme, vendored) can resolve in the in-memory fs;
		// skip imports whose replacement points at the repo on disk.
		IgnoreModuleDoesNotExist: true,
	})
	if err != nil {
		return err
	}

	// Rebuilds run through Hugo's incremental change-event pipeline, so enable
	// Running/Watch and propagate to per-language configs (read by the `hugo.*`
	// template namespace).
	cfg.Base.WorkingDir = ""
	cfg.Base.Internal.Running = true
	cfg.Base.Internal.Watch = true
	cfg.Base.EnableGitInfo = false

	for _, languageConfig := range cfg.LanguageConfigMap {
		languageConfig.Internal.Running = true
		languageConfig.Internal.Watch = true
		languageConfig.Build.BuildStats.Enable = false
		if languageConfig.Params == nil {
			languageConfig.Params = hmaps.Params{}
		}
		languageConfig.Params["env_client"] = true
	}
	builder.Cfg = cfg
	builder.Fs = hugofs.NewFrom(builder.Afs, cfg.GetFirstLanguageConfig().BaseConfig())

	return nil
}

func (builder *editorSiteBuilder) createSites() error {
	if err := builder.loadConfig(); err != nil {
		return fmt.Errorf("failed to load config: %w", err)
	}

	builder.Fs.PublishDir = hugofs.NewCreateCountingFs(builder.Fs.PublishDir)

	sites, err := hugolib.NewHugoSites(deps.DepsCfg{
		Fs:      builder.Fs,
		Configs: builder.Cfg,
	})
	if err != nil {
		return fmt.Errorf("failed to create sites: %w", err)
	}
	builder.Sites = sites

	if err := patchWasmRemoteTransport(sites); err != nil {
		return fmt.Errorf("failed to patch the wasm remote transport: %w", err)
	}

	return nil
}

// build clears pending changes even when it fails, as `hugo server` does, so a
// failed build can't leave the builder permanently dirty and replay the same
// failing events on every render.
func (builder *editorSiteBuilder) build() error {
	events := builder.changeEvents()
	builder.changedFiles = nil
	builder.removedFiles = nil

	if builder.Sites == nil {
		if err := builder.createSites(); err != nil {
			return err
		}
		events = nil
	} else if builder.needsFullRebuild {
		// A previous build failed, which can leave Hugo's incremental state
		// inconsistent (replaying events has panicked), so recover with a full
		// rebuild instead of replaying events.
		events = nil
	}
	builder.needsFullRebuild = false

	err := builder.Sites.Build(hugolib.BuildCfg{NoBuildLock: true}, events...)
	if err != nil {
		builder.needsFullRebuild = true

		// Logged errors surface only as "logged N error(s)"; include the
		// messages so the editor's error card shows the cause.
		if logged := capErrorLines(strings.TrimSpace(builder.Sites.Log.Errors()), 5); logged != "" {
			err = fmt.Errorf("%w\n\n%s", err, logged)
		}
	}
	return err
}

// capErrorLines trims s to at most max lines, noting how many were dropped, so
// the editor's error card stays readable.
func capErrorLines(s string, max int) string {
	if s == "" {
		return ""
	}
	lines := strings.Split(s, "\n")
	if len(lines) <= max {
		return s
	}
	lines = append(lines[:max:max], fmt.Sprintf("… %d more line(s)", len(lines)-max))
	return strings.Join(lines, "\n")
}

// buildIfDirty runs the initial build when the site doesn't exist yet, then
// an incremental build only when files changed since the last build, so
// renders with nothing pending skip the build entirely.
func (builder *editorSiteBuilder) buildIfDirty() error {
	if builder.Sites == nil {
		return builder.build()
	}

	if len(builder.changedFiles) == 0 && len(builder.removedFiles) == 0 {
		return nil
	}

	return builder.build()
}

func (builder *editorSiteBuilder) writeFile(filename, content string) {
	filename = normalizeMemfsPath(filename)
	if err := afero.WriteFile(builder.Afs, filepath.FromSlash(filename), []byte(content), 0755); err != nil {
		fmt.Println(fmt.Sprintf("Failed to write file: %s", err))
		return
	}

	builder.changedFiles = append(builder.changedFiles, filename)
}

func (builder *editorSiteBuilder) removeFile(filename string) {
	filename = normalizeMemfsPath(filename)
	if err := builder.Afs.Remove(filename); err != nil {
		fmt.Println(fmt.Sprintf("Failed to remove file: %s", err))
		return
	}

	// Publish-dir files aren't Hugo source files, so their removal shouldn't
	// be fed back in as a change event.
	if !strings.HasPrefix(filepath.ToSlash(filename), "public/") {
		builder.removedFiles = append(builder.removedFiles, filename)
	}
}

func (builder *editorSiteBuilder) readFile(filename string) (string, error) {
	filename = normalizeMemfsPath(filename)
	b, err := afero.ReadFile(builder.Afs, filepath.Clean(filename))
	if err != nil {
		return "", err
	}
	return string(b), nil
}

func (builder *editorSiteBuilder) changeEvents() []fsnotify.Event {
	var events []fsnotify.Event

	for _, v := range builder.changedFiles {
		events = append(events, fsnotify.Event{
			Name: v,
			Op:   fsnotify.Write,
		})
	}

	for _, v := range builder.removedFiles {
		events = append(events, fsnotify.Event{
			Name: v,
			Op:   fsnotify.Remove,
		})
	}

	return events
}

// normalizeMemfsPath maps the browser's site-root-relative source paths
// ("/content/blog/one.md") to the in-memory fs's slash-less relative form,
// which Hugo's contentDir/dataDir/layoutDir also use.
func normalizeMemfsPath(p string) string {
	return strings.TrimPrefix(filepath.ToSlash(p), "/")
}

var builder editorSiteBuilder

var renderMutex sync.Mutex

func main() {
	builder = editorSiteBuilder{Afs: afero.NewMemMapFs()}

	log.SetOutput(io.Discard)

	c := make(chan struct{}, 0)
	js.Global().Set("writeHugoFiles", js.FuncOf(writeHugoFiles))
	js.Global().Set("removeHugoFiles", js.FuncOf(removeHugoFiles))
	js.Global().Set("readHugoFiles", js.FuncOf(readHugoFiles))
	js.Global().Set("initHugoEditorSite", js.FuncOf(initHugoEditorSite))
	js.Global().Set("renderHugoPartials", js.FuncOf(renderHugoPartials))
	<-c
}

func errorValue(format string, args ...interface{}) js.Value {
	return js.ValueOf(map[string]interface{}{
		"error": fmt.Sprintf(format, args...),
	})
}

func writeHugoFiles(this js.Value, args []js.Value) interface{} {
	var writeFiles map[string]string
	if err := json.Unmarshal([]byte(args[0].String()), &writeFiles); err != nil {
		return errorValue("bad writeHugoFiles payload: %s", err)
	}

	for fileName, fileContents := range writeFiles {
		builder.writeFile(fileName, fileContents)
	}
	return nil
}

func removeHugoFiles(this js.Value, args []js.Value) interface{} {
	var removeFiles []string
	if err := json.Unmarshal([]byte(args[0].String()), &removeFiles); err != nil {
		return errorValue("bad removeHugoFiles payload: %s", err)
	}

	for _, fileName := range removeFiles {
		builder.removeFile(fileName)
	}
	return nil
}

func readHugoFiles(this js.Value, args []js.Value) interface{} {
	var readFiles []string
	if err := json.Unmarshal([]byte(args[0].String()), &readFiles); err != nil {
		return errorValue("bad readHugoFiles payload: %s", err)
	}

	fileContents := make(map[string]interface{})
	for _, fileName := range readFiles {
		contents, err := builder.readFile(fileName)
		if err != nil {
			continue
		}
		fileContents[fileName] = contents
	}

	return js.ValueOf(fileContents)
}

func initHugoEditorSite(this js.Value, args []js.Value) interface{} {
	if err := builder.loadConfig(); err != nil {
		return errorValue("failed to load config: %s", err)
	}

	builder.writeFile(filepath.Join(
		builder.Cfg.Base.LayoutDir, "_default", "__cc-dispatch.html"), dispatchView)
	return nil
}

// renderRequests is the browser's queued batch: the one render target every
// request shares, plus the requests to render against it.
type renderRequests struct {
	Target   string          `json:"target"`
	Requests []renderRequest `json:"requests"`
}

type renderRequest struct {
	ID      string          `json:"id"`
	Partial string          `json:"partial"`
	Props   json.RawMessage `json:"props"`
}

func (builder *editorSiteBuilder) targetPage(target string) page.Page {
	target = normalizeMemfsPath(target)
	if target != "" && builder.Sites != nil {
		for _, s := range builder.Sites.Sites {
			for _, p := range s.Pages() {
				f := p.File()
				if f == nil {
					continue
				}
				// `target` is slash-normalized; `filepath.Join` uses the OS
				// separator, so normalize it too or Windows never matches.
				if filepath.ToSlash(filepath.Join(builder.Cfg.Base.ContentDir, f.Path())) != target {
					continue
				}
				return p
			}
		}
	}
	return nil
}

func renderHugoPartials(this js.Value, args []js.Value) interface{} {
	if len(args) != 2 || args[1].Type() != js.TypeFunction {
		return errorValue("renderHugoPartials requires a callback function argument")
	}
	callback := args[1]

	deliver := func(html string, err error) {
		result := map[string]interface{}{}
		if err != nil {
			result["error"] = err.Error()
		} else {
			result["html"] = html
		}
		callback.Invoke(js.ValueOf(result))
	}

	var payload renderRequests
	if err := json.Unmarshal([]byte(args[0].String()), &payload); err != nil {
		deliver("", fmt.Errorf("bad renderHugoPartials payload: %s", err))
		return nil
	}
	reqs := payload.Requests
	if len(reqs) == 0 {
		deliver("", errors.New("renderHugoPartials requires at least one request"))
		return nil
	}
	for _, req := range reqs {
		if req.Partial == "" {
			deliver("", errors.New("renderHugoPartials requires a \"partial\" name on every request"))
			return nil
		}
	}

	go func() {
		html, err := builder.buildAndRender(payload.Target, reqs)
		deliver(html, err)
	}()

	return nil
}

func (builder *editorSiteBuilder) buildAndRender(target string, reqs []renderRequest) (string, error) {
	renderMutex.Lock()
	defer renderMutex.Unlock()

	if err := builder.buildIfDirty(); err != nil {
		return "", fmt.Errorf("editor site build failed: %s", err)
	}
	return builder.renderBatch(target, reqs)
}

func (builder *editorSiteBuilder) renderBatch(target string, reqs []renderRequest) (string, error) {
	requests := make(map[string]interface{}, len(reqs))
	for _, req := range reqs {
		var props interface{}
		if len(req.Props) > 0 {
			if err := json.Unmarshal(req.Props, &props); err != nil {
				return "", fmt.Errorf("bad props for %s: %s", req.Partial, err)
			}
		}
		requests[req.ID] = map[string]interface{}{
			"partial": req.Partial,
			"props":   props,
		}
	}
	// Decode the batch through Hugo's YAML decoder so props decode with identical types
	encoded, err := json.Marshal(requests)
	if err != nil {
		return "", fmt.Errorf("failed to encode render batch: %s", err)
	}
	decoded, err := metadecoders.Decoder{}.UnmarshalToMap(encoded, metadecoders.YAML)
	if err != nil {
		return "", fmt.Errorf("failed to decode render batch: %s", err)
	}
	hmaps.PrepareParams(decoded)

	renderTarget := builder.targetPage(target)
	if renderTarget == nil {
		renderTarget = page.NopPage
	}
	store := builder.Sites.GetTemplateStore()
	ctx := store.PrepareTopLevelRenderCtx(context.Background(), renderTarget)
	tmpl := store.LookupByPath(dispatchViewPath)
	if tmpl == nil {
		return "", fmt.Errorf("dispatch view %q not found", dispatchViewPath)
	}
	var out strings.Builder
	if err := store.ExecuteWithContext(ctx, tmpl, &out,
		map[string]interface{}{"cc_requests": decoded}); err != nil {
		return "", fmt.Errorf("failed to render the dispatch view for %q: %w", target, err)
	}
	return out.String(), nil
}
