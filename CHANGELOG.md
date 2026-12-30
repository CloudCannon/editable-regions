# Changelog

## 0.0.26

- Fixed an issue where `Astro.locals` would be undefined in Astro components in the Visual Editor

## 0.0.24

- Added support for Preact sites
- Added support for Preact components in Astro sites

## 0.0.23

- Added explicit version ranges for integration peer dependencies
- Added support for Astro versions newer than 2.0
- Fixed an issue where Astro components failed to render in the visual editor on Astro 7.4.9+
- Added support for Vue 2.7 in the standalone Vue integration
- Added support for Eleventy 1.x and 2.x
- Fixed an issue where Astro collection entries loaded in the visual editor kept the file extension on `id` and did not match the IDs Astro produces for content collections. Entry IDs now match Astro 5, 6, and 7 content collections, as well as their legacy collection modes.
- Fixed a `getEntry` lookup by ID when an entry also has a slug
- Fixed an issue where Astro `Picture` components in the visual editor dropped `pictureAttributes` and rendered Picture-only props, such as `formats` and `widths`, as `<img>` attributes
- Fixed an issue where Svelte 4 components failed to render in the visual editor because `flushSync` is not available
- Added support for forwarding slot content to Svelte 4 components in Astro components
- Fixed an issue where the Svelte integration used top-level await, which broke SvelteKit builds targeting ES2020 (the default for Vite 4–6)
- Fixed an issue where the Svelte `EditableRegions` component required a TypeScript preprocessor on Svelte 3.47+ and 4
- Added support for Svelte 3.47 and newer

## 0.0.22

- Fixed an issue where Hugo partials, shortcodes, and render hooks in Hugo 0.146+ template directories (`_partials`, `_shortcodes`, `_markup`) were missing in the visual editor
- Fixed an issue where render hooks in per-section `_markup` directories, such as `layouts/blog/_markup/`, were skipped in the visual editor
- Fixed an issue where the Hugo renderer would fail to recover after encountering a content parsing error
- Added automated tests for the Hugo integration minimum version
- Added support for passing custom input configuration to source editable regions, using the `data-input` and `data-input-config` attributes

## 0.0.21

- Fixed an issue where 11ty builds would fail when run on Windows
- Added automated tests for MacOS and Windows

## 0.0.20

- Added support for Hugo partials in editable regions
- Fixed an issue where clicking an image editable region did nothing if its input config was still loading
- Added an `EditableRegions` component to the React, Vue, and Svelte integrations. Use this component at the root of your component tree to coordinate editable region hydration with the framework's hydration.
- Added `window.editableRegions` and an `editable-regions:load` event which fires once `window.editableRegions` is set. You can use these to dynamically create editable region nodes.
- Added `_dynamic` to the supported values for `data-editable`. Elements with `data-editable="_dynamic"` will not be hydrated automatically, but will still be detected as editable regions. This means you can attach editable region nodes to them dynamically via scripts.
- Fixed an issue where nested editable regions could hydrate before their parent if they had absolute data paths.

## 0.0.19

- Added full support for Svelte components and Svelte in Astro components
- Added full support for Vue components and Vue in Astro components
- Fixed an issue where React in Astro components would not render correctly in some cases
- Fixed an issue where slot contents would not be passed through Astro components in some cases
- Fixed an issue where Liquid components could not include partials with a non-`.liquid` extension, such as `.html`, in the visual editor
- Stopped warning that this plugin's own Eleventy module was skipped during config replay — it always is, by design
- Fixed an issue where Eleventy sites with large collections were slow to load in the visual editor. Collections are now only fetched when a component uses them
  - `{{ collections | json }}` now renders an empty object per collection — serialise a single collection instead
- Fixed an issue where the Eleventy live-editing bundle could fail with `ReferenceError: process is not defined`
- Fixed an issue where filters and shortcodes from an `async` Eleventy config or plugin were unavailable in the visual editor
- Fixed an issue where chained config calls, such as `eleventyConfig.ignores.add(...)`, made an Eleventy config's filters and shortcodes unavailable in the visual editor
- Fixed an issue where a Node-only plugin passed to `addPlugin` made later filters and shortcodes unavailable in the visual editor
- Added a minimum Node version of 20.19

## 0.0.18

- Added full support for Eleventy sites with liquid components.

## 0.0.17

- Fixed an issue where text nodes were not re-rendering correctly in some cases

## 0.0.16

- Adds experimental support for Svelte components.

## 0.0.14

- Updated to TypeScript 6 internally.

## 0.0.13

- Improved compatibility for `astro:content` in component editable regions. The `render` function now returns the collection entry's frontmatter as `remarkPluginFrontmatter` instead of an empty object.
- Fixed an issue where image editable region data panels wouldn't update correctly if the image element was removed from the DOM.
- Fixed an issue where text editable regions were not correctly escaping snippets in codeblocks for MDX file content.
- Added experimental support for Eleventy sites with liquid components.

## 0.0.11

- Fixed an issue where component editable regions wouldn't correctly update the tag name of child editable regions.
- Fixed an issue where component editable regions would sometimes briefly show an error state when the editor first loaded.

## 0.0.10

- Component editable regions now display an error when the component key cannot be found within 4 seconds.
- Added support for passing literal values to editable regions, using `data-literal-*` attributes.
- Added the `@length` special prop to array editable regions.
- Added the `@index` special prop to array-item editable regions.
- Fixed an issue where some Astro virtual modules were being shimmed unnecessarily, preventing them from functioning on the client.
  - The Astro client router and view transitions will now function alongside the editable regions integration
- Fixed an issue where noscript tags inside editable components would always be active when viewed in Chrome.
- Array and component editable regions now reuse partial renders from parent editable regions. This should improve rendering performance and allow for sub components to render correctly in more cases.
