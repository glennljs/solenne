import { Check, Pencil, Plus, RotateCcw, Send, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandMark, ThinkingMark } from "./icons";

const WORKING = [
	"Thinking…",
	"Reading your household…",
	"Checking your items…",
	"Working out the details…",
	"Putting it together…",
	"Almost there…",
];

const Q1 = "What's slipping this week?";
const Q2 = "Add: pay school fees Friday — and put it on me";

type Visible = {
	s0: boolean;
	thinkA: boolean;
	s1: boolean;
	s2: boolean;
	thinkB: boolean;
	s3: boolean;
	s4: boolean;
	s5: boolean;
};

const HIDDEN: Visible = {
	s0: false,
	thinkA: false,
	s1: false,
	s2: false,
	thinkB: false,
	s3: false,
	s4: false,
	s5: false,
};

function prefersReducedMotion() {
	return (
		typeof window !== "undefined" &&
		window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
	);
}

function TypeChip({ tone, label }: { tone: string; label: string }) {
	return (
		<span
			className={`inline-flex shrink-0 rounded-full px-1.5 py-px text-[0.62rem] font-semibold ${tone}`}
		>
			{label}
		</span>
	);
}

function AnswerRow({
	tone,
	label,
	text,
	when,
	urgent,
}: {
	tone: string;
	label: string;
	text: string;
	when: string;
	urgent?: boolean;
}) {
	return (
		<div className="flex items-center gap-2 rounded-lg border border-oat-light bg-surface px-2.5 py-1.5">
			<TypeChip tone={tone} label={label} />
			<span className="min-w-0 flex-1 truncate text-[0.78rem] font-medium text-espresso">
				{text}
			</span>
			<span
				className={`shrink-0 text-[0.68rem] ${urgent ? "font-semibold text-type-deadline" : "text-espresso-50"}`}
			>
				{when}
			</span>
		</div>
	);
}

/**
 * The hero's "Ask & Tell" demo, staged as a live chat with Sol inside the
 * same card chrome the rest of the site uses. The choreography is a
 * cancellable async timeline (guarded by a run id) that advances message
 * visibility, per-character typing, the rotating "thinking" copy, and the
 * proposal → applied → follow-up beats. Replay restarts the timeline;
 * reduced motion renders the finished conversation statically.
 */
export function ConversationDemo() {
	const [vis, setVis] = useState<Visible>(HIDDEN);
	const [typedQ1, setTypedQ1] = useState("");
	const [typedQ2, setTypedQ2] = useState("");
	const [caret, setCaret] = useState<"q1" | "q2" | null>(null);
	const [thinkingText, setThinkingText] = useState(WORKING[0]);
	const [proposalDim, setProposalDim] = useState(false);

	const bodyRef = useRef<HTMLDivElement>(null);
	const runId = useRef(0);
	const timeouts = useRef<number[]>([]);
	const intervals = useRef<number[]>([]);

	const clearTimers = useCallback(() => {
		for (const id of timeouts.current) window.clearTimeout(id);
		for (const id of intervals.current) window.clearInterval(id);
		timeouts.current = [];
		intervals.current = [];
	}, []);

	const scrollDown = useCallback(() => {
		window.requestAnimationFrame(() => {
			const body = bodyRef.current;
			if (body) body.scrollTop = body.scrollHeight;
		});
	}, []);

	const showStatic = useCallback(() => {
		clearTimers();
		runId.current += 1;
		setVis({
			s0: true,
			thinkA: false,
			s1: true,
			s2: true,
			thinkB: false,
			s3: true,
			s4: true,
			s5: true,
		});
		setTypedQ1(Q1);
		setTypedQ2(Q2);
		setCaret(null);
		setProposalDim(false);
	}, [clearTimers]);

	const play = useCallback(() => {
		clearTimers();
		const myRun = ++runId.current;
		const alive = () => myRun === runId.current;

		// Reset to an empty conversation.
		setVis(HIDDEN);
		setTypedQ1("");
		setTypedQ2("");
		setCaret(null);
		setProposalDim(false);

		const sleep = (ms: number) =>
			new Promise<void>((resolve) => {
				const id = window.setTimeout(resolve, ms);
				timeouts.current.push(id);
			});

		const show = (key: keyof Visible) =>
			setVis((v) => ({ ...v, [key]: true }));
		const hide = (key: keyof Visible) =>
			setVis((v) => ({ ...v, [key]: false }));

		const typeInto = async (
			which: "q1" | "q2",
			text: string,
			speed: number,
		) => {
			const setTyped = which === "q1" ? setTypedQ1 : setTypedQ2;
			setCaret(which);
			for (let i = 0; i <= text.length; i++) {
				if (!alive()) return;
				setTyped(text.slice(0, i));
				await sleep(speed);
			}
			if (alive()) setCaret(null);
		};

		const startRotate = () => {
			let k = 0;
			setThinkingText(WORKING[0]);
			const id = window.setInterval(() => {
				if (!alive()) {
					window.clearInterval(id);
					return;
				}
				k = (k + 1) % WORKING.length;
				setThinkingText(WORKING[k]);
			}, 900);
			intervals.current.push(id);
			return () => window.clearInterval(id);
		};

		void (async () => {
			await sleep(350);
			if (!alive()) return;
			show("s0");
			await typeInto("q1", Q1, 26);
			if (!alive()) return;

			await sleep(360);
			if (!alive()) return;
			show("thinkA");
			scrollDown();
			const stopA = startRotate();
			await sleep(1900);
			if (!alive()) return;
			stopA();
			hide("thinkA");
			show("s1");
			scrollDown();

			await sleep(900);
			if (!alive()) return;
			show("s2");
			scrollDown();
			await typeInto("q2", Q2, 24);
			if (!alive()) return;

			await sleep(420);
			if (!alive()) return;
			show("thinkB");
			scrollDown();
			const stopB = startRotate();
			await sleep(1900);
			if (!alive()) return;
			stopB();
			hide("thinkB");
			show("s3");
			scrollDown();

			await sleep(1500);
			if (!alive()) return;
			setProposalDim(true);

			await sleep(700);
			if (!alive()) return;
			show("s4");
			scrollDown();

			await sleep(650);
			if (!alive()) return;
			show("s5");
			scrollDown();
		})();
	}, [clearTimers, scrollDown]);

	// Kick off once the conversation scrolls into view; reduced motion skips
	// straight to the finished state.
	const convoRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (prefersReducedMotion()) {
			showStatic();
			return clearTimers;
		}

		const node = convoRef.current;
		if (!node || !("IntersectionObserver" in window)) {
			const id = window.setTimeout(play, 600);
			timeouts.current.push(id);
			return clearTimers;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries[0]?.isIntersecting) {
					observer.disconnect();
					const id = window.setTimeout(play, 400);
					timeouts.current.push(id);
				}
			},
			{ threshold: 0.3 },
		);
		observer.observe(node);

		return () => {
			observer.disconnect();
			runId.current += 1;
			clearTimers();
		};
	}, [play, showStatic, clearTimers]);

	const onReplay = () => {
		if (prefersReducedMotion()) {
			showStatic();
			return;
		}
		play();
	};

	const enter = "animate-slide-up motion-reduce:animate-none";

	return (
		<div ref={convoRef}>
			<div className="overflow-hidden rounded-xl border border-oat bg-surface shadow-lg">
				{/* Header bar — rhymes with the home page's email card */}
				<div className="flex items-center gap-2.5 border-b border-oat-light bg-oat-light/40 px-5 py-3">
					<BrandMark className="h-7 w-7 shrink-0" />
					<div className="min-w-0 flex-1 leading-tight">
						<p className="m-0 text-[0.8rem] font-semibold text-espresso">
							Sol
						</p>
						<p className="m-0 flex items-center gap-1.5 text-[0.65rem] text-espresso-50">
							<span
								className="h-1.5 w-1.5 rounded-full bg-sage motion-safe:animate-pulse"
								aria-hidden="true"
							/>
							Ask &amp; tell
						</p>
					</div>
					<span className="shrink-0 rounded-full border border-oat bg-cream px-2.5 py-0.5 text-[0.65rem] text-espresso-50">
						the Lee family
					</span>
				</div>

				{/* Conversation */}
				<div
					ref={bodyRef}
					className="flex h-[25rem] flex-col gap-3 overflow-y-auto px-4 py-4 sm:px-5"
				>
					{/* 1: user question */}
					{vis.s0 && (
						<div
							className={`max-w-[85%] self-end rounded-2xl rounded-br-md bg-sage px-3.5 py-2 text-[0.85rem] leading-snug text-white ${enter}`}
						>
							{typedQ1}
							{caret === "q1" && (
								<span
									className="ml-px inline-block h-[0.95em] w-px translate-y-px animate-pulse bg-white/90"
									aria-hidden="true"
								/>
							)}
						</div>
					)}

					{/* thinking A */}
					{vis.thinkA && (
						<div className={`flex items-center gap-2 self-start ${enter}`}>
							<ThinkingMark className="h-4 w-4 animate-spin [animation-duration:2.6s]" />
							<span className="text-xs text-espresso-50">{thinkingText}</span>
						</div>
					)}

					{/* 2: Sol's answer */}
					{vis.s1 && (
						<div
							className={`w-full max-w-[95%] self-start rounded-2xl rounded-bl-md border border-oat bg-cream px-3.5 py-3 ${enter}`}
						>
							<p className="m-0 text-[0.85rem] leading-snug text-espresso-75">
								Three things need a hand before the weekend:
							</p>
							<div className="mt-2.5 flex flex-col gap-1.5">
								<AnswerRow
									tone="bg-type-deadline/10 text-type-deadline"
									label="Deadline"
									text="Permission slip — soccer trip"
									when="Overdue"
									urgent
								/>
								<AnswerRow
									tone="bg-type-payment/10 text-type-payment"
									label="Payment"
									text="$12 museum fee"
									when="Wed"
								/>
								<AnswerRow
									tone="bg-type-form/10 text-type-form"
									label="Form"
									text="Volunteer sign-up"
									when="Fri"
								/>
							</div>
						</div>
					)}

					{/* 3: user command */}
					{vis.s2 && (
						<div
							className={`max-w-[85%] self-end rounded-2xl rounded-br-md bg-sage px-3.5 py-2 text-[0.85rem] leading-snug text-white ${enter}`}
						>
							{typedQ2}
							{caret === "q2" && (
								<span
									className="ml-px inline-block h-[0.95em] w-px translate-y-px animate-pulse bg-white/90"
									aria-hidden="true"
								/>
							)}
						</div>
					)}

					{/* thinking B */}
					{vis.thinkB && (
						<div className={`flex items-center gap-2 self-start ${enter}`}>
							<ThinkingMark className="h-4 w-4 animate-spin [animation-duration:2.6s]" />
							<span className="text-xs text-espresso-50">{thinkingText}</span>
						</div>
					)}

					{/* 4: proposal — the trust beat */}
					{vis.s3 && (
						<div
							className={`w-full self-start rounded-xl border border-sage/40 bg-surface shadow-sm transition-opacity duration-500 ${enter} ${
								proposalDim ? "opacity-45" : "opacity-100"
							}`}
						>
							<div className="flex items-center gap-2.5 border-b border-oat-light px-3.5 py-2.5">
								<span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-light text-sage-dark">
									<Plus className="h-3.5 w-3.5" aria-hidden="true" />
								</span>
								<div className="min-w-0 leading-tight">
									<p className="m-0 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-sage-dark">
										Add item · needs your okay
									</p>
									<p className="m-0 truncate text-[0.82rem] font-medium text-espresso">
										Add &ldquo;Pay school fees&rdquo;
									</p>
								</div>
							</div>
							<div className="px-3.5 py-2.5">
								<div className="rounded-lg border border-oat-light bg-cream px-3 py-2">
									<p className="m-0 text-[0.82rem] font-medium text-espresso">
										Pay school fees
									</p>
									<p className="m-0 mt-1 flex flex-wrap items-center gap-1.5">
										<TypeChip
											tone="bg-type-payment/10 text-type-payment"
											label="Payment"
										/>
										<span className="text-[0.7rem] text-espresso-50">
											Fri, Oct 17
										</span>
										<TypeChip tone="bg-sage-light text-sage-dark" label="You" />
									</p>
								</div>
							</div>
							<div className="flex gap-1.5 px-3.5 pb-3">
								<button
									type="button"
									disabled={proposalDim}
									className="inline-flex items-center gap-1 rounded-lg bg-sage px-2.5 py-1.5 text-[0.72rem] font-semibold text-white"
								>
									<Check className="h-3 w-3" aria-hidden="true" /> Confirm
								</button>
								<button
									type="button"
									className="inline-flex items-center gap-1 rounded-lg border border-oat px-2.5 py-1.5 text-[0.72rem] font-medium text-espresso-75"
								>
									<Pencil className="h-3 w-3" aria-hidden="true" /> Edit
								</button>
								<button
									type="button"
									className="inline-flex items-center gap-1 rounded-lg border border-oat px-2.5 py-1.5 text-[0.72rem] font-medium text-espresso-50"
								>
									<X className="h-3 w-3" aria-hidden="true" /> Reject
								</button>
							</div>
						</div>
					)}

					{/* 5: applied + follow-up */}
					{vis.s4 && (
						<div
							className={`inline-flex items-center gap-1.5 self-start rounded-full bg-sage-light px-3 py-1.5 text-xs font-medium text-sage-dark ${enter}`}
						>
							<Check className="h-3.5 w-3.5" aria-hidden="true" />
							Added to Friday &amp; assigned to you
						</div>
					)}
					{vis.s5 && (
						<div
							className={`max-w-[85%] self-start rounded-2xl rounded-bl-md border border-oat bg-cream px-3.5 py-2 text-[0.85rem] leading-snug text-espresso-75 ${enter}`}
						>
							Done. Want a nudge Thursday night so it&rsquo;s not a Friday
							scramble?
						</div>
					)}
				</div>

				{/* Composer */}
				<div className="flex items-center gap-2 border-t border-oat-light px-4 py-3">
					<div className="flex-1 truncate rounded-full border border-oat bg-cream px-4 py-2 text-[0.8rem] text-stone">
						Ask or tell Sol anything…
					</div>
					<button
						type="button"
						aria-label="Send"
						className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage text-white transition-colors hover:bg-sage-dark"
					>
						<Send className="h-4 w-4" aria-hidden="true" />
					</button>
				</div>
			</div>

			<div className="mt-3 flex items-center justify-center">
				<button
					type="button"
					onClick={onReplay}
					className="inline-flex items-center gap-1.5 rounded-full border border-oat bg-surface px-3 py-1.5 text-xs font-medium text-espresso-50 transition-colors hover:border-stone hover:text-espresso"
				>
					<RotateCcw className="h-3 w-3" aria-hidden="true" /> Replay
				</button>
			</div>
		</div>
	);
}
