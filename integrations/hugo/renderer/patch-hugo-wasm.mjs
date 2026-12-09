// Hugo 0.168 validates the resolved address of remote fetches by installing a
// net.Dialer on the default transport (its SSRF fix). Go's js/wasm transport
// only falls back to fetch() when no DialContext is set, so
// that hook makes resources.GetRemote dial (which can't work under wasm)
// instead of calling fetch().
//
// Skip the dial-time hook for js/wasm. The URL allowlist
// (security.http.urls) is still enforced by Hugo before any request, and the
// browser/Node runtime resolves and enforces the actual network boundary.
// Dial-time address validation is inherently unavailable there anyway.
//
// Run against a temporary copy of the Hugo module. Fails loudly if upstream
// code no longer matches, so the workaround gets revisited rather than
// silently skipped.

import fs from "node:fs";

const target = process.argv[2];
if (!target) {
	throw new Error("usage: patch-hugo-wasm.mjs <path/to/create.go>");
}

let source = fs.readFileSync(target, "utf8");

function replaceOnce(from, to, label) {
	if (!source.includes(from)) {
		throw new Error(`patch-hugo-wasm: could not find ${label} in ${target}`);
	}
	source = source.replace(from, to);
}

if (!/^\t"runtime"$/m.test(source)) {
	replaceOnce(
		'\t"path/filepath"\n',
		'\t"path/filepath"\n\t"runtime"\n',
		"the filepath import",
	);
}

replaceOnce(
	"\tbase.DialContext = secureDialer.DialContext\n",
	'\tif runtime.GOOS != "js" {\n\t\tbase.DialContext = secureDialer.DialContext\n\t}\n',
	"the direct-dial assignment",
);

replaceOnce(
	"\tif !sec.HTTP.ProxyFromEnvironment {\n",
	'\tif !sec.HTTP.ProxyFromEnvironment || runtime.GOOS == "js" {\n',
	"the proxy-from-environment branch",
);

fs.writeFileSync(target, source);
