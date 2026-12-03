import "../../helpers/globals.js";
import preactRenderer from "@astrojs/preact/server.js";
import { h, render } from "preact";
import { addFrameworkRenderer, queueForClientSideRender } from "./index.js";

const slotName = (str: string): string =>
	str.trim().replace(/[-_]([a-z])/g, (_, w) => w.toUpperCase());

type SlotProps = { value: string; name?: string };

/**
 * Mirrors `StaticHtml` from `@astrojs/preact`: renders slot HTML that Astro has
 * already processed without escaping it again.
 */
const Slot = ({ value, name }: SlotProps) =>
	h("astro-slot", {
		name,
		dangerouslySetInnerHTML: { __html: value },
	});

addFrameworkRenderer({
	name: "@astrojs/preact",
	clientEntrypoint: "@astrojs/preact/client.js",
	// Preact's check renders any function-shaped component, so it runs last and
	// only claims components the more specific renderers did not.
	priority: 3,
	ssr: {
		check: function (this: any, Component, props, children, metadata) {
			return preactRenderer.check.call(
				this,
				Component,
				props,
				children,
				metadata,
			);
		},
		renderToStaticMarkup: async function (
			this: any,
			Component,
			props,
			inputSlotted,
			metadata,
		) {
			if (metadata?.hydrate) {
				const { default: children, ...slotted } = inputSlotted;
				const slots: Record<string, any> = {};
				for (const [key, value] of Object.entries(slotted)) {
					slots[slotName(key)] = h(Slot, { value, name: key });
				}

				const newProps = { ...props, ...slots };
				const child = h(
					Component,
					newProps,
					children != null ? h(Slot, { value: children }) : children,
				);

				const id = queueForClientSideRender((node) => {
					render(child, node);
				});

				return {
					html: `<div data-editable-region-csr-id=${id}></div>`,
				};
			}

			return preactRenderer.renderToStaticMarkup.call(
				this,
				Component,
				props,
				inputSlotted,
				{ ...metadata, astroStaticSlot: true, hydrate: false },
			);
		},
	},
});
