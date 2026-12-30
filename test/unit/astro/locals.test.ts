import { expect, test } from "vitest";

import "../_fixtures/astro/dist/_astro/live-editing.js";

test("renders the locals component", async () => {
	const el = await window.cc_components?.["astro-locals-outer"]({
		title: "Hello from the locals",
	});

	expect(el?.querySelector(".locals-inner")).toBeTruthy();
	expect(el?.querySelector(".locals-inner")?.textContent).toBe(
		"Hello from the locals",
	);
});

test("clears locals between re-renders", async () => {
	await window.cc_components?.["astro-locals-outer"]({
		title: "Hidden 1",
	});

	await window.cc_components?.["astro-locals-outer"]({
		title: "Hidden 2",
	});

	const el = await window.cc_components?.["astro-locals-outer"]({
		title: "Hello from the locals",
	});

	expect(el?.querySelector(".locals-inner")).toBeTruthy();
	expect(el?.querySelector(".locals-inner")?.textContent).toBe(
		"Hello from the locals",
	);
});
