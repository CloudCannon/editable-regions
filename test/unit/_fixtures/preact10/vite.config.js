import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
	resolve: {
		// The package is linked with `file:`, so resolve Preact from the fixture
		// instead of the repository's own Preact 11 install.
		dedupe: ["preact"],
	},
	esbuild: {
		jsx: "automatic",
		jsxImportSource: "preact",
	},
	build: {
		minify: false,
		rollupOptions: {
			input: "src/live-editing.tsx",
			output: {
				format: "es",
				entryFileNames: "live-editing.js",
				inlineDynamicImports: true,
			},
		},
	},
});
