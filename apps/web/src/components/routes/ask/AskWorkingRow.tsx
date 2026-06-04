import { useEffect, useState } from "react";
import { AIShimmerText } from "@/components/AIShimmerText";
import { ASK_WORKING_STATEMENTS } from "./askShared";

const ROTATE_INTERVAL_MS = 2600;

const prefersReducedMotion = () =>
	typeof window !== "undefined" &&
	typeof window.matchMedia === "function" &&
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Cycles the working statements every few seconds. Holds on the first entry
// ("Thinking…") when the user prefers reduced motion.
const useRotatingStatement = () => {
	const [index, setIndex] = useState(0);

	useEffect(() => {
		if (prefersReducedMotion()) return;
		const timer = window.setInterval(() => {
			setIndex((current) => (current + 1) % ASK_WORKING_STATEMENTS.length);
		}, ROTATE_INTERVAL_MS);
		return () => window.clearInterval(timer);
	}, []);

	return ASK_WORKING_STATEMENTS[index] ?? ASK_WORKING_STATEMENTS[0];
};

// In-transcript "Solenne is working" cue. Deliberately bubble-less and inline
// (like ChatGPT/Claude): a single shimmering line, swapped on a short interval.
export const AskWorkingRow = () => {
	const statement = useRotatingStatement();
	return (
		<div
			className="flex justify-start px-1 py-0.5"
			role="status"
			aria-live="polite"
		>
			<span key={statement} className="text-sm ask-working-line">
				<AIShimmerText>{statement}</AIShimmerText>
			</span>
		</div>
	);
};
