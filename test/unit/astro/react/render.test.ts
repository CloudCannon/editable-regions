import { expect, test } from "vitest";

import "../../_fixtures/astro/dist/_astro/live-editing.js";

test("a React component renders to static HTML through the Astro SSR pipeline", async () => {
	const el = await window.cc_components?.["astro-react-static"]({});

	expect(el?.querySelector(".react-static")).toBeTruthy();
	expect(el?.querySelector(".react-static h2")?.textContent).toBe(
		"Hello from React",
	);
	expect(el?.querySelector(".react-static p")?.textContent).toBe(
		"Static React component inside Astro",
	);
});

test("the rendered static React component matches the snapshot", async () => {
	const el = await window.cc_components?.["astro-react-static"]({});

	expect(el?.outerHTML).toMatchSnapshot();
});

test("a React forwardRef component is claimed by the React renderer", async () => {
	// Vue's check also matches objects with a `render` key, which includes
	// forwardRef objects. React's priority must let it claim the component first.
	const el = await window.cc_components?.["astro-react-forward-ref"]({});

	expect(el?.querySelector(".react-forward-ref span")?.textContent).toBe(
		"Forwarded React",
	);
	expect(el?.querySelector(".react-forward-ref input")).toBeTruthy();
});
