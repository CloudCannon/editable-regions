import { expect, test } from "vitest";

import { registerPreactComponent } from "../../../integrations/preact.js";
import {
	CounterComponent,
	StaticComponent,
} from "../_fixtures/preact/components.js";

test("the registered renderer returns an HTMLElement (a <div> root)", async () => {
	registerPreactComponent("preact-static", StaticComponent);
	const el = await window.cc_components?.["preact-static"]({});

	expect(el).toBeInstanceOf(HTMLElement);
	expect(el?.tagName).toBe("DIV");
});

test("the rendered DOM matches the snapshot for a static component", async () => {
	registerPreactComponent("preact-static", StaticComponent);
	const el = await window.cc_components?.["preact-static"]({});

	expect(el?.outerHTML).toMatchSnapshot();
});

test("props passed to the renderer reach the Preact component and match the snapshot", async () => {
	registerPreactComponent("preact-counter", CounterComponent);
	const el = await window.cc_components?.["preact-counter"]({ count: 7 });

	expect(el?.outerHTML).toMatchSnapshot();
});

test("default props apply when the renderer is called without them", async () => {
	registerPreactComponent("preact-counter", CounterComponent);
	const el = await window.cc_components?.["preact-counter"]({});

	expect(el?.outerHTML).toMatchSnapshot();
});
