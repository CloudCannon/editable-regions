import PreactSlotChild from "./preact-slot-child-inner.jsx";

export default function PreactSlotParentInner({
	title = "Nested Preact Slots",
	children,
	footer,
}) {
	return (
		<div className="preact-slot-parent">
			<h2>{title}</h2>
			<PreactSlotChild footer={footer}>{children}</PreactSlotChild>
		</div>
	);
}
