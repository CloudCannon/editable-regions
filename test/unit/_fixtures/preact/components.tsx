/** @jsxImportSource preact */
import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

interface CounterProps {
	count?: number;
}

interface SlotProps {
	children?: ComponentChildren;
}

/** Minimal Preact component with no props. */
export const StaticComponent = () => <p>hello from preact</p>;

/** Preact component with a `count` prop. */
export const CounterComponent = ({ count = 0 }: CounterProps) => (
	<p>count: {count}</p>
);

/** Interactive Preact component with internal state. */
export const InteractiveCounter = () => {
	const [count, setCount] = useState(0);
	return (
		<div className="interactive-counter">
			<button
				type="button"
				className="increment"
				onClick={() => setCount((c) => c + 1)}
			>
				+1
			</button>
			<span className="count">{count}</span>
		</div>
	);
};

/** Preact component that renders its children inside a shell. */
export const SlotShell = ({ children }: SlotProps) => (
	<div className="slot-shell">{children}</div>
);

/** Preact component that composes with SlotShell, passing children to the child. */
export const SlotParent = () => (
	<div className="slot-parent">
		<SlotShell>
			<p className="slotted">slotted from parent</p>
		</SlotShell>
	</div>
);
