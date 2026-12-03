import { forwardRef } from "react";

const ForwardedInput = forwardRef(function ForwardedInput({ label }, _ref) {
	return (
		<div className="react-forward-ref">
			<span>{label}</span>
			<input readOnly />
		</div>
	);
});

export default ForwardedInput;
