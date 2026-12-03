import { useState } from "preact/hooks";

export default function PreactCounter({ label = "Preact Counter" }) {
	const [count, setCount] = useState(0);

	return (
		<div className="preact-counter">
			<h2>{label}</h2>
			<p>Count: {count}</p>
			<button type="button" onClick={() => setCount((c) => c + 1)}>
				Increment
			</button>
		</div>
	);
}
