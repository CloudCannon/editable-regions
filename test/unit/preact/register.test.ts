import { expect, test } from "vitest";

import { registerPreactComponent } from "../../../integrations/preact.js";
import { StaticComponent } from "../_fixtures/preact/components.js";

test("registerPreactComponent adds a renderer under the given key on window.cc_components", () => {
	registerPreactComponent("preact-static", StaticComponent);

	expect(window.cc_components).toBeTruthy();
	expect(typeof window.cc_components?.["preact-static"]).toBe("function");
});

test("registerPreactComponent overwrites a previously registered key", () => {
	registerPreactComponent("preact-static", StaticComponent);
	const first = window.cc_components?.["preact-static"];

	registerPreactComponent("preact-static", StaticComponent);
	const second = window.cc_components?.["preact-static"];

	expect(second).not.toBe(first);
});
