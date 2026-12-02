export default function PreactSlotChild({ children, footer }) {
	return (
		<div className="preact-slot-child">
			{children}
			<div className="footer-slot">{footer}</div>
		</div>
	);
}
