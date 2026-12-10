package main

import (
	"fmt"
	"net/http"
	"reflect"
	"runtime"
	"unsafe"

	"github.com/gohugoio/hugo/hugolib"
	"github.com/gohugoio/hugo/tpl/tplimpl"
)

// patchWasmRemoteTransport clears the dial-time hook Hugo 0.168 installs on
// the transport used by resources.GetRemote. Go's js/wasm RoundTripper only
// falls back to fetch() when DialContext is nil, so with a dialer set remote
// fetches try to dial (which cannot work in wasm) and fail.
//
// Hugo has no public transport hook, so reach the client through the template
// namespace it exposes for the resources package. The URL allowlist is still
// enforced before each request, and dial-time address validation is inherently
// unavailable in wasm, where the host resolves addresses.
func patchWasmRemoteTransport(sites *hugolib.HugoSites) error {
	if runtime.GOOS != "js" {
		return nil
	}

	seen := make(map[*tplimpl.TemplateStore]bool)
	patch := func(store *tplimpl.TemplateStore) error {
		if store == nil || seen[store] {
			return nil
		}
		seen[store] = true
		if err := clearRemoteDialContext(store); err != nil {
			return fmt.Errorf("resources.GetRemote workaround: %w", err)
		}
		return nil
	}

	for _, site := range sites.Sites {
		if site == nil || site.Deps == nil {
			continue
		}
		if err := patch(site.Deps.TemplateStore); err != nil {
			return err
		}
	}

	if sites.Deps != nil {
		if err := patch(sites.Deps.TemplateStore); err != nil {
			return err
		}
	}

	return nil
}

func clearRemoteDialContext(store *tplimpl.TemplateStore) (err error) {
	defer func() {
		if r := recover(); r != nil {
			err = fmt.Errorf("%v", r)
		}
	}()

	ns := store.GetTemplateFuncsNamespace("resources")

	// *resources.Namespace -> createClient (*create.Client) -> httpClient
	// (*http.Client) -> Transport (the cached/retrying RoundTripper).
	transport := fieldValue(ns, "createClient", "httpClient", "Transport")
	// That RoundTripper wraps Hugo's retrying transport, whose base is the
	// *http.Transport that carries the dialer.
	base := fieldValue(transport, "Transport", "base")

	httpTransport, ok := base.(*http.Transport)
	if !ok {
		return fmt.Errorf("unexpected remote transport base %T", base)
	}
	httpTransport.DialContext = nil

	return nil
}

// fieldValue walks exported and unexported fields by name, dereferencing
// pointers and interfaces along the way. It is deliberately strict: a schema
// change panics and is reported as an error so the workaround is revisited.
func fieldValue(root any, path ...string) any {
	v := reflect.ValueOf(root)

	for _, name := range path {
		for v.Kind() == reflect.Pointer || v.Kind() == reflect.Interface {
			if v.IsNil() {
				panic(fmt.Sprintf("nil value before field %q", name))
			}
			v = v.Elem()
		}

		field := v.FieldByName(name)
		if !field.IsValid() {
			panic(fmt.Sprintf("field %q not found in %s", name, v.Type()))
		}
		if field.CanAddr() {
			field = reflect.NewAt(field.Type(), unsafe.Pointer(field.UnsafeAddr())).Elem()
		}
		v = field
	}

	return v.Interface()
}
