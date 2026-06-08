import { useCallback, useEffect, useRef, useState } from "react";
import {
	BrandMark,
	IconBattery,
	IconCheck,
	IconEdit,
	IconPlus,
	IconReplay,
	IconSend,
	IconSignal,
	IconWifi,
	IconX,
	ThinkingMark,
} from "./icons";
import { revealDelay } from "./styleUtils";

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

/**
 * The hero's "Ask & Tell" demo. The original prototype drove this with
 * imperative DOM mutation; here the same choreography is modeled as React
 * state: a cancellable async timeline (guarded by a run id) advances message
 * visibility, the per-character typing, the rotating "thinking" copy, and the
 * proposal → applied → follow-up beats. Replay restarts the timeline; reduced
 * motion renders the finished conversation statically.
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

	const cls = (visible: boolean, base: string) =>
		visible ? `${base} show` : base;

	return (
		<div className="convo-stage reveal" style={revealDelay(200)}>
			<div className="phone">
				<div className="phone__frame">
					<div className="phone__screen">
						<div className="phone__island" aria-hidden="true" />
						<div className="phone__status" aria-hidden="true">
							<span className="phone__time">9:41</span>
							<span className="phone__glyphs">
								<IconSignal />
								<IconWifi />
								<IconBattery />
							</span>
						</div>
						<div className="convo" id="convo" ref={convoRef}>
							<div className="convo__head">
								<BrandMark className="convo__avatar" />
								<div className="convo__id">
									<b>Solenne</b>
									<div className="convo__status">
										<span className="live" /> Ask &amp; Tell
									</div>
								</div>
								<span className="convo__chip">the Lee family</span>
							</div>

							<div className="convo__body" ref={bodyRef}>
								{/* 1: user question */}
								<div className={cls(vis.s0, "msg msg--user")}>
									<div className="bubble">
										{typedQ1}
										{caret === "q1" && <span className="caret" />}
									</div>
								</div>

								{/* thinking A */}
								<div className={cls(vis.thinkA, "thinking")}>
									<ThinkingMark className="thinking__mark" />
									<span className="thinking__text">{thinkingText}</span>
								</div>

								{/* 2: bot answer */}
								<div className={cls(vis.s1, "msg msg--bot")}>
									<div className="answer">
										<div className="answer__line">
											Three things need a hand before the weekend:
										</div>
										<div className="rows">
											<div className="row">
												<span className="tag tag--deadline">Deadline</span>
												<span className="label">
													Permission slip — soccer trip
												</span>
												<span className="when">Overdue</span>
											</div>
											<div className="row">
												<span className="tag tag--payment">Payment</span>
												<span className="label">$12 museum fee</span>
												<span className="when">Wed</span>
											</div>
											<div className="row">
												<span className="tag tag--form">Form</span>
												<span className="label">Volunteer sign-up</span>
												<span className="when">Fri</span>
											</div>
										</div>
									</div>
								</div>

								{/* 3: user command */}
								<div className={cls(vis.s2, "msg msg--user")}>
									<div className="bubble">
										{typedQ2}
										{caret === "q2" && <span className="caret" />}
									</div>
								</div>

								{/* thinking B */}
								<div className={cls(vis.thinkB, "thinking")}>
									<ThinkingMark className="thinking__mark" />
									<span className="thinking__text">{thinkingText}</span>
								</div>

								{/* 4: proposal */}
								<div
									className={cls(vis.s3, "proposal")}
									style={
										proposalDim
											? {
													opacity: 0.45,
													transition: "opacity .4s, transform .4s",
												}
											: undefined
									}
								>
									<div className="proposal__top">
										<span className="proposal__ic">
											<IconPlus />
										</span>
										<div>
											<div className="proposal__k">Add item · needs your okay</div>
											<div className="proposal__t">Add “Pay school fees”</div>
										</div>
									</div>
									<div className="proposal__body">
										<div className="draft">
											<div className="draft__t">Pay school fees</div>
											<div className="draft__m">
												<span className="tag tag--payment">Payment</span>
												<span className="meta">Fri, Oct 17</span>
												<span className="tag tag--you">You</span>
											</div>
										</div>
									</div>
									<div className="proposal__acts">
										<button
											className="pbtn pbtn--confirm"
											type="button"
											disabled={proposalDim}
										>
											<IconCheck /> Confirm
										</button>
										<button className="pbtn pbtn--edit" type="button">
											<IconEdit /> Edit
										</button>
										<button className="pbtn pbtn--reject" type="button">
											<IconX /> Reject
										</button>
									</div>
								</div>

								{/* 5: applied + follow up */}
								<div className={cls(vis.s4, "applied")}>
									<IconCheck /> Added to Friday &amp; assigned to you
								</div>
								<div className={cls(vis.s5, "msg msg--bot")}>
									<div className="bubble">
										Done. Want a nudge Thursday night so it's not a Friday
										scramble?
									</div>
								</div>
							</div>

							<div className="convo__composer">
								<div className="convo__input">Ask or tell Solenne anything…</div>
								<button
									className="convo__send"
									type="button"
									aria-label="Send"
								>
									<IconSend />
								</button>
							</div>
						</div>
						<div className="phone__home" aria-hidden="true" />
					</div>
				</div>
			</div>
			<button className="convo__replay" type="button" onClick={onReplay}>
				<IconReplay /> Replay
			</button>
		</div>
	);
}
