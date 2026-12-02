import { expect, test } from "vitest";

import "../../_fixtures/astro/dist/_astro/live-editing.js";

test("a Preact component with children renders its shell and slot content through the Astro SSR pipeline", async () => {
	// The Preact renderer forwards slot content (children) via an
	// astro-static-slot element.
	const el = await window.cc_components?.["astro-preact-slotted"]({});

	expect(el?.querySelector(".preact-slotted")).toBeTruthy();
	expect(el?.querySelector(".preact-slotted h2")?.textContent).toBe(
		"Slotted Preact",
	);
	expect(el?.querySelector(".preact-slotted .slotted")?.textContent).toBe(
		"Slotted from Astro",
	);
});

test("the slotted Preact component matches the snapshot", async () => {
	const el = await window.cc_components?.["astro-preact-slotted"]({});

	expect(el?.outerHTML).toMatchSnapshot();
});

test("default and named slots are forwarded through nested Preact components with a client directive", async () => {
	const el = await window.cc_components?.["astro-preact-nested-slots"]({});

	expect(el?.querySelector(".preact-slot-parent h2")?.textContent).toBe(
		"Nested Preact Slots",
	);
	expect(el?.querySelector(".preact-slot-child .slotted")?.textContent).toBe(
		"Slot passed through Preact",
	);
	expect(
		el?.querySelector(".preact-slot-child .footer-slot")?.textContent,
	).toBe("Footer passed through Preact");
});

test("the nested slotted Preact component matches the snapshot", async () => {
	const el = await window.cc_components?.["astro-preact-nested-slots"]({});

	// Snapshot the inner component (excludes Astro's hydration script and CSR wrapper).
	const inner = el?.querySelector(".preact-slot-parent");
	expect(inner?.outerHTML).toMatchSnapshot();
});
