import "../helpers/globals.js";
import type {
	ComponentChildren,
	FunctionComponent,
	HTMLAttributes,
} from "preact";
import { h, render } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { addEditableComponentRenderer } from "../helpers/cloudcannon.js";

declare module "preact" {
	namespace JSX {
		interface IntrinsicElements {
			"editable-component": HTMLAttributes<HTMLElement> & {
				class?: string;
				"data-prop": string;
				"data-component": string;
			};
			"editable-text": HTMLAttributes<HTMLElement> & {
				class?: string;
				"data-prop": string;
				"data-type"?: "block" | "text" | "span";
			};
			"editable-image": HTMLAttributes<HTMLElement> & {
				class?: string;
				"data-prop"?: string;
				"data-prop-src"?: string;
				"data-prop-alt"?: string;
				"data-prop-title"?: string;
			};
			"editable-source": HTMLAttributes<HTMLElement> & {
				class?: string;
				"data-path": string;
				"data-key": string;
			};
			"editable-array": HTMLAttributes<HTMLElement> & {
				class?: string;
				"data-prop": string;
				"data-id-key"?: string;
				"data-component-key"?: string;
				"data-component"?: string;
				"data-direction"?: "column" | "row" | "column-reverse" | "row-reverse";
			};
			"editable-array-item": HTMLAttributes<HTMLElement> & {
				class?: string;
				"data-id"?: string;
				"data-component"?: string;
			};
		}
	}
}

export type EditableRegionsProps = Omit<
	HTMLAttributes<HTMLElement>,
	"data-prop"
> & {
	tag?: string;
	children?: ComponentChildren;
};

export const registerPreactComponent = (
	key: string,
	component: unknown,
): void => {
	const wrappedComponent = (props: Record<string, any>): HTMLElement => {
		const rootEl = document.createElement("div");
		render(h(component as any, props), rootEl);
		return rootEl;
	};

	addEditableComponentRenderer(key, wrappedComponent);
};

// Waits for framework hydration before connecting, so regions aren't mutated mid-hydration.
export const EditableRegions: FunctionComponent<EditableRegionsProps> = (
	props,
) => {
	const elementRef = useRef<HTMLElement | null>(null);
	const editableRef = useRef<any>(null);
	const Tag = props.tag ?? "div";

	useEffect(() => {
		const connectEditable = (regions: any) => {
			if (!regions || editableRef.current || !elementRef.current) {
				return;
			}

			editableRef.current = new regions.Editable(elementRef.current);
			editableRef.current.connect();
		};

		const onLoad = () => {
			connectEditable((window as any).editableRegions);
		};

		if ((window as any).editableRegions) {
			connectEditable((window as any).editableRegions);
		} else {
			document.addEventListener("editable-regions:load", onLoad, {
				once: true,
			});
		}

		return () => {
			document.removeEventListener("editable-regions:load", onLoad);
			editableRef.current?.disconnect();
			editableRef.current = null;
		};
	}, []);

	// data-prop and data-literal are controlled here; user-supplied ones are dropped.
	const forwarded: Record<string, any> = {};
	for (const [name, value] of Object.entries(props)) {
		if (name === "tag" || /^data-(prop|literal)/i.test(name)) {
			continue;
		}

		forwarded[name] = value;
	}

	return h(Tag, {
		...forwarded,
		ref: elementRef,
		"data-editable": "_dynamic",
		"data-prop": "",
	} as any);
};
