import { expect, test } from "vitest";

import "../../_fixtures/astro/dist/_astro/live-editing.js";

test("a Preact component renders to static HTML through the Astro SSR pipeline", async () => {
	const el = await window.cc_components?.["astro-preact-static"]({});

	expect(el?.querySelector(".preact-static")).toBeTruthy();
	expect(el?.querySelector(".preact-static h2")?.textContent).toBe(
		"Hello from Preact",
	);
	expect(el?.querySelector(".preact-static p")?.textContent).toBe(
		"Static Preact component inside Astro",
	);
});

test("the rendered static Preact component matches the snapshot", async () => {
	const el = await window.cc_components?.["astro-preact-static"]({});

	expect(el?.outerHTML).toMatchSnapshot();
});
