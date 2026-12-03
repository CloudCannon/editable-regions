import { useState } from "preact/hooks";

export default function PreactCounterInner({ label = "Preact Counter" }) {
	const [count, setCount] = useState(0);
	return (
		<div className="preact-counter">
			<h2>{label}</h2>
			<p className="count">Count: {count}</p>
			<button
				type="button"
				className="increment"
				onClick={() => setCount((c) => c + 1)}
			>
				Increment
			</button>
		</div>
	);
}
