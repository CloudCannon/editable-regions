import editableRegions from "@cloudcannon/editable-regions/astro-integration";
import { defineConfig, envField } from "astro/config";

import preact from "@astrojs/preact";
import react from "@astrojs/react";
import svelte from "@astrojs/svelte";
import vue from "@astrojs/vue";

// https://astro.build/config
export default defineConfig({
  site: "https://example.com",
  integrations: [
    editableRegions(),
    react({ include: ["**/react-*"] }),
    preact({ include: ["**/preact-*"] }),
    svelte(),
    vue(),
  ],
  i18n: {
    defaultLocale: "en",
    locales: ["en", "es", "fr"],
  },
  vite: {
    resolve: {
      // The package is linked with `file:`, so force the site's Preact and
      // @astrojs/preact copies. Otherwise the renderer loads the repo root's
      // Preact and its check fails against the site's components.
      dedupe: ["preact", "@astrojs/preact"],
    },
    build: {
      minify: false,
      sourcemap: 'inline'
    }
  },
  env: {
    schema: {
      PUBLIC_API_URL: envField.string({
        context: "client",
        access: "public",
        default: "https://api.example.com",
      }),
      PUBLIC_FEATURE_FLAG: envField.boolean({
        context: "client",
        access: "public",
        default: true,
      }),
      SECRET_API_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
    },
  },
});
