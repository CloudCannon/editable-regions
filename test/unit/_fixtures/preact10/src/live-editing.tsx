import { registerPreactComponent } from "@cloudcannon/editable-regions/preact";

import { EditableRegionsFixture } from "./editable-regions.js";
import { Greeting } from "./greeting.js";

registerPreactComponent("preact10-greeting", Greeting);
registerPreactComponent("preact10-editable-regions", EditableRegionsFixture);
