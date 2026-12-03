import { useState } from "preact/hooks";

export function Greeting({ name = "Preact" }) {
	return <p className="greeting">Hello from {name}</p>;
}

export function Counter({ label = "Preact Counter" }) {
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
