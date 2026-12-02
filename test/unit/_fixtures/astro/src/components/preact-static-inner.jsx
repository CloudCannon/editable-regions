export default function PreactStaticInner({ title = "Preact Static" }) {
	return (
		<div className="preact-static">
			<h2>{title}</h2>
			<p>Static Preact component inside Astro</p>
		</div>
	);
}
