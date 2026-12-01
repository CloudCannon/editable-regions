import { EditableRegions } from "../../../integrations/svelte/index.js";

// `EditableRegions` must be a component constructor, not a component instance.
type ComponentConstructor = new (...args: any[]) => unknown;
export const Svelte5ComponentConstructor: ComponentConstructor =
	EditableRegions;
