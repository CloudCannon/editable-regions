import { EditableRegions } from "@cloudcannon/editable-regions/preact";

interface EditableRegionsFixtureProps {
	message?: string;
}

export function EditableRegionsFixture({
	message = "",
}: EditableRegionsFixtureProps) {
	return (
		<EditableRegions
			tag="section"
			class="outer"
			data-extra="ok"
			style={{ color: "red" }}
		>
			<span className="inner">{message}</span>
		</EditableRegions>
	);
}
