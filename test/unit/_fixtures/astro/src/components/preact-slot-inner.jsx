export default function PreactSlotInner(props) {
	const { title = "Preact Slotted", children } = props;
	return (
		<div className="preact-slotted">
			<h2>{title}</h2>
			{children}
		</div>
	);
}
