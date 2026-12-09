#!/bin/bash
# Builds the Hugo renderer WASM and installs it (gzipped) into the Hugo
# module's assets directory, where the bundle pipeline fingerprints and
# publishes it for sites consuming the module.
set -e

cd "$(dirname "$0")"

OUTPUT="hugo_renderer.wasm"
ASSETS_DIR="../hugo-module/assets/_cloudcannon"

# Hugo 0.168's SSRF fix sets a DialContext on the HTTP transport, which makes
# Go's js/wasm RoundTripper skip fetch() and dial instead. Build against a
# temporary copy with the dial hook disabled for js/wasm (see the patch script
# for the rationale and its guard rails).
#
# The copy lives at a fixed relative path so the replacement module path baked
# into the binary is stable; that keeps the build reproducible.
HUGO_DIR="$(go list -m -f '{{.Dir}}' github.com/gohugoio/hugo)"
PATCH_DIR=".hugo-patch"
MODFILE=".hugo-patch.mod"
MODSUM=".hugo-patch.sum"
trap 'rm -rf "$PATCH_DIR" "$MODFILE" "$MODSUM"' EXIT

rm -rf "$PATCH_DIR" "$MODFILE" "$MODSUM"
cp -R "$HUGO_DIR" "$PATCH_DIR"
chmod -R u+w "$PATCH_DIR"
node ./patch-hugo-wasm.mjs "$PATCH_DIR/resources/resource_factories/create/create.go"

cp go.mod "$MODFILE"
cp go.sum "$MODSUM"
go mod edit -modfile="$MODFILE" -replace "github.com/gohugoio/hugo=./$PATCH_DIR"

# -trimpath and -buildvcs=false strip checkout-specific paths and VCS
# state, so the release asset is reproducible across build machines.
GOOS=js GOARCH=wasm go build -modfile="$MODFILE" -tags nodeploy -trimpath -buildvcs=false -ldflags="-s -w" -o "$OUTPUT"
printf "Built Hugo renderer WASM: "
ls -lh "$OUTPUT" | awk '{print $5}'

mkdir -p "$ASSETS_DIR"
# -n: no embedded timestamp, so identical builds produce identical bytes and
# the fingerprinted URL only changes when the renderer actually changes.
gzip --keep --force -n "$OUTPUT"
mv "$OUTPUT.gz" "$ASSETS_DIR/hugo_renderer.wasm.gz"
printf "Compressed renderer installed at $ASSETS_DIR/hugo_renderer.wasm.gz: "
ls -lh "$ASSETS_DIR/hugo_renderer.wasm.gz" | awk '{print $5}'
