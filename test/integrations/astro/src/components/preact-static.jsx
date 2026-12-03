export default function PreactStatic({ title = "Preact Static" }) {
	return (
		<div className="preact-static">
			<h2>{title}</h2>
			<p>This is a static Preact component with no client interactivity.</p>
		</div>
	);
}
