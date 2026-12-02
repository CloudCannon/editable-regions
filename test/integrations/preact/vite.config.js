import { defineConfig } from "vite";

export default defineConfig({
	resolve: {
		// The package is linked with `file:`, so resolve Preact from the site
		// instead of the repository's own Preact install.
		dedupe: ["preact"],
	},
	esbuild: {
		jsx: "automatic",
		jsxImportSource: "preact",
	},
	build: {
		minify: false,
	},
});
