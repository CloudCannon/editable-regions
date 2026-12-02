import { expect, test } from "vitest";

import "../../_fixtures/astro/dist/_astro/live-editing.js";

test("a Preact component with useState is client-side rendered and interactive through the Astro integration", async () => {
	const element = await window.cc_components?.["astro-preact-counter"]({});
	if (!element) throw new Error("renderer returned null");

	const button = element.querySelector<HTMLButtonElement>(".increment");
	expect(button).toBeTruthy();
	button?.click();

	await new Promise((resolve) => setTimeout(resolve, 0));

	expect(element.querySelector(".count")?.textContent).toBe("Count: 1");
});

test("the rendered Preact counter matches the snapshot", async () => {
	const el = await window.cc_components?.["astro-preact-counter"]({});

	// Snapshot inner component (excludes Astro-injected scripts/styles and CSR wrapper).
	const inner = el?.querySelector(".preact-counter");
	expect(inner?.outerHTML).toMatchSnapshot();
});
