import { SendHorizontal } from "lucide-react";
import { useState } from "react";

interface AskComposerProps {
	sending: boolean;
	notice: string | null;
	onSubmit: (text: string) => void;
	// "bar" — pinned to the bottom of an active transcript. "hero" — the larger,
	// centered input that anchors the empty state.
	variant?: "bar" | "hero";
}

// Message input for the Ask thread. Enter sends; Shift+Enter inserts a newline.
export const AskComposer = ({
	sending,
	notice,
	onSubmit,
	variant = "bar",
}: AskComposerProps) => {
	const [text, setText] = useState("");
	const isHero = variant === "hero";

	const submit = () => {
		const trimmed = text.trim();
		if (!trimmed || sending) return;
		onSubmit(trimmed);
		setText("");
	};

	return (
		<div
			className={
				isHero
					? "rounded-2xl border border-oat bg-surface px-3 py-3 shadow-sm transition-colors focus-within:border-sage focus-within:ring-1 focus-within:ring-sage/30"
					: "border-t border-oat bg-surface px-4 py-3"
			}
		>
			{/* In the bar, the border spans the full panel while the input stays a
			    readable centered column (the hero is already width-constrained). */}
			<div className={isHero ? "" : "mx-auto w-full max-w-3xl"}>
				{notice ? (
					<p role="alert" className="m-0 mb-2 text-xs text-type-deadline">
						{notice}
					</p>
				) : null}
				<div className="flex items-end gap-2">
					<textarea
						aria-label="Message Solenne"
						value={text}
						onChange={(event) => setText(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === "Enter" && !event.shiftKey) {
								event.preventDefault();
								submit();
							}
						}}
						placeholder={
							isHero ? "Ask or tell Solenne anything…" : "Ask or tell Solenne…"
						}
						rows={1}
						className={`flex-1 resize-none bg-transparent text-espresso leading-relaxed placeholder:text-stone focus:outline-none ${
							isHero
								? "max-h-40 min-h-[2.75rem] px-1 py-1 text-base"
								: "max-h-32 min-h-[2.5rem] rounded-lg border border-oat bg-surface px-3 py-2 text-sm transition-colors focus:border-sage focus:ring-1 focus:ring-sage/30"
						}`}
					/>
					<button
						type="button"
						aria-label="Send"
						onClick={submit}
						disabled={sending || text.trim().length === 0}
						className={`flex shrink-0 items-center justify-center border-none bg-sage text-white transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50 ${
							isHero ? "h-10 w-10 rounded-xl" : "h-10 w-10 rounded-lg"
						}`}
					>
						<SendHorizontal className="h-4 w-4" />
					</button>
				</div>
			</div>
		</div>
	);
};
