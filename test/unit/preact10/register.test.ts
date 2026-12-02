import { render } from "preact";
import { afterEach, expect, test, vi } from "vitest";

import "../_fixtures/preact10/dist/live-editing.js";

const roots: HTMLElement[] = [];

afterEach(async () => {
	while (roots.length > 0) {
		const root = roots.pop();
		if (root) render(null, root);
	}
	await new Promise((resolve) => setTimeout(resolve, 0));
});

test("renders a real Preact 10 component", async () => {
	const el = await window.cc_components?.["preact10-greeting"]({
		name: "Preact 10",
	});

	expect(el?.querySelector(".greeting")?.textContent).toBe("Hello Preact 10");
});

test("EditableRegions forwards attrs, class, and children on Preact 10", async () => {
	const el = await window.cc_components?.["preact10-editable-regions"]({
		message: "hello",
	});
	if (el) roots.push(el);

	const section = el?.querySelector("section");

	expect(section?.getAttribute("data-editable")).toBe("_dynamic");
	expect(section?.getAttribute("data-prop")).toBe("");
	expect(section?.classList.contains("outer")).toBe(true);
	expect(section?.getAttribute("data-extra")).toBe("ok");
	expect((section as HTMLElement | null)?.style.color).toBe("red");
	expect(el?.querySelector(".inner")?.textContent).toBe("hello");
});

test("EditableRegions connects to the rendered element on mount", async () => {
	const instances: Array<{ element: Element }> = [];

	class MockEditable {
		element: Element;

		constructor(element: Element) {
			this.element = element;
			instances.push(this);
		}

		connect() {}
		disconnect() {}
	}

	(window as any).editableRegions = { Editable: MockEditable };

	try {
		const el = await window.cc_components?.["preact10-editable-regions"]({
			message: "ref",
		});
		if (el) roots.push(el);

		await vi.waitFor(() => expect(instances).toHaveLength(1));
		expect(instances[0].element).toBe(el?.querySelector("section"));
	} finally {
		delete (window as any).editableRegions;
	}
});
