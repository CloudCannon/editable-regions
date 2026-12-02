import {
	EditableRegions,
	registerPreactComponent,
} from "@cloudcannon/editable-regions/preact";
import { render } from "preact";

import { Counter, Greeting } from "./components.jsx";

registerPreactComponent("preact-greeting", Greeting);
registerPreactComponent("preact-counter", Counter);

render(
	<EditableRegions tag="main">
		<h1>Preact Standalone Integration Test</h1>

		<section>
			<h2>Registered Preact components</h2>
			<div data-editable="component" data-component="preact-greeting" />
			<div data-editable="component" data-component="preact-counter" />
		</section>
	</EditableRegions>,
	document.querySelector("#app"),
);
