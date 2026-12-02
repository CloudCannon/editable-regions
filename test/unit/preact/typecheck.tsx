/** @jsxImportSource preact */
import { EditableRegions } from "../../../integrations/preact.js";

// Type-only check: the integration augments Preact's JSX namespace with the
// editable-region custom elements.
export const element = (
	<EditableRegions tag="main">
		<editable-component data-component="cta" data-prop="cta">
			<p>CTA</p>
		</editable-component>
		<editable-text data-prop="title">Title</editable-text>
	</EditableRegions>
);
