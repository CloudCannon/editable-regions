import { expect, test } from "vitest";

// Built bundle — run `npm run test:build-astro2-fixture` first.
import "../_fixtures/astro2/dist/_astro/live-editing.js";

test("renders an Astro 2 component", async () => {
	const el = await window.cc_components?.["astro2-greeting"]({
		name: "Astro 2",
	});

	expect(el?.querySelector(".greeting")?.textContent).toBe("Hello Astro 2");
});

test("renders Astro 2 slots as escaped text, matching a build", async () => {
	const el = await window.cc_components?.["astro2-slot"]({});
	const wrapper = el?.querySelector(".wrapper");

	expect(wrapper?.querySelector(".inner")).toBeNull();
	expect(wrapper?.textContent?.trim()).toBe(
		'<p class="inner">slot content</p>',
	);
});

test("defines ENV_CLIENT and the legacy collections mode", () => {
	expect((window as any).__envClient).toBe(true);
	expect((window as any).__collectionsMode).toBe("legacy");
});

test("set:html still renders slots as HTML on Astro 2", async () => {
	const el = await window.cc_components?.["astro2-set-html"]({});

	expect(el?.querySelector(".set-html .inner")?.textContent).toBe(
		"slot content",
	);
});
