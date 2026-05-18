import { CheckCircle2 } from "lucide-react";
import { Wordmark, CtaButton } from "../shared";

function Conversation({ scale = "md" }: { scale?: "sm" | "md" | "lg" }) {
	const messages: { who: "Mom" | "Dad"; text: string }[] = [
		{ who: "Mom", text: "Did you sign Maya's permission slip?" },
		{ who: "Dad", text: "I thought YOU were doing it 😬" },
		{ who: "Mom", text: "Field trip is TODAY." },
		{ who: "Dad", text: "…" },
	];

	const s = {
		sm: {
			text: "text-sm",
			label: "text-[9px]",
			pad: "px-3.5 py-2.5",
			gap: "gap-2.5",
			labelGap: "mb-0.5",
			radius: "rounded-2xl",
			tailL: "rounded-bl-sm",
			tailR: "rounded-br-sm",
		},
		md: {
			text: "text-[19px]",
			label: "text-[11px]",
			pad: "px-5 py-3.5",
			gap: "gap-3.5",
			labelGap: "mb-1",
			radius: "rounded-2xl",
			tailL: "rounded-bl-sm",
			tailR: "rounded-br-sm",
		},
		lg: {
			text: "text-[30px]",
			label: "text-base",
			pad: "px-7 py-5",
			gap: "gap-5",
			labelGap: "mb-1.5",
			radius: "rounded-3xl",
			tailL: "rounded-bl-md",
			tailR: "rounded-br-md",
		},
	}[scale];

	return (
		<div className={`flex flex-col ${s.gap}`}>
			{messages.map((m, i) => {
				const isMom = m.who === "Mom";
				return (
					<div
						key={i}
						className={`flex flex-col ${isMom ? "items-start" : "items-end"}`}
					>
						<p
							className={`m-0 ${s.labelGap} font-mono font-semibold uppercase tracking-[0.2em] ${s.label} ${
								isMom ? "text-sage-dark" : "text-espresso"
							}`}
						>
							{m.who}
						</p>
						<div
							className={`max-w-[82%] font-medium leading-snug ${s.pad} ${s.text} ${s.radius} ${
								isMom
									? `${s.tailL} bg-sage-light text-sage-dark`
									: `${s.tailR} border-2 border-espresso/15 bg-cream text-espresso`
							}`}
						>
							{m.text}
						</div>
					</div>
				);
			})}
		</div>
	);
}

export function IMessage_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-12 pb-10 pt-10">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-sm font-medium text-espresso-50">For coparents</span>
			</div>
			<h1 className="mt-4 font-display text-[40px] font-medium leading-[1.02] tracking-tight text-espresso">
				Stop the{" "}
				<span className="italic text-sage">“I thought you were handling it”</span>{" "}
				texts.
			</h1>
			<div className="mt-5 flex-1">
				<p className="m-0 mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-espresso-50">
					Every coparent · 7:43am
				</p>
				<Conversation scale="md" />
			</div>
			<div className="mt-5 flex items-end justify-between gap-6">
				<div className="flex flex-col gap-1.5">
					<div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-sage-light px-3 py-1 text-xs font-medium text-sage-dark">
						<CheckCircle2 className="h-3.5 w-3.5" />
						One shared list. Both phones in sync.
					</div>
					<p className="max-w-xs text-sm leading-snug text-espresso-75">
						Solenne assigns every form, fee, and pickup to the right parent.
					</p>
				</div>
				<CtaButton size="md" />
			</div>
		</div>
	);
}

export function IMessage_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-base font-medium text-espresso-50">For coparents</span>
			</div>
			<h1 className="mt-10 font-display text-[68px] font-medium leading-[1.05] tracking-tight text-espresso">
				Stop the{" "}
				<span className="italic text-sage">
					“I thought you were handling it”
				</span>{" "}
				texts.
			</h1>
			<div className="mt-10 flex-1">
				<p className="m-0 mb-5 font-mono text-base font-semibold uppercase tracking-[0.2em] text-espresso-50">
					Every coparent · 7:43am
				</p>
				<Conversation scale="lg" />
			</div>
			<div className="mt-10 flex flex-col gap-5">
				<div className="inline-flex w-fit items-center gap-2 rounded-full bg-sage-light px-4 py-2 text-base font-medium text-sage-dark">
					<CheckCircle2 className="h-5 w-5" />
					One shared list. Both phones in sync.
				</div>
				<div className="flex items-end justify-between gap-6">
					<p className="max-w-md text-xl leading-snug text-espresso-75">
						Solenne assigns every form, fee, and pickup to the right parent.
					</p>
					<CtaButton />
				</div>
			</div>
		</div>
	);
}

export function IMessage_Horizontal() {
	return (
		<div className="flex h-full w-full bg-cream px-10 py-8">
			<div className="flex w-[460px] flex-col justify-between pr-8">
				<Wordmark size="sm" />
				<h1 className="font-display text-[34px] font-medium leading-[1.0] tracking-tight text-espresso">
					Stop the{" "}
					<span className="italic text-sage">“I thought you were handling it”</span>{" "}
					texts.
				</h1>
				<div className="flex items-end justify-between gap-3">
					<p className="text-sm leading-snug text-espresso-75">
						One shared list. Both phones in sync.
					</p>
					<CtaButton size="sm" />
				</div>
			</div>
			<div className="flex-1">
				<p className="m-0 mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-espresso-50">
					Every coparent · 7:43am
				</p>
				<Conversation scale="sm" />
			</div>
		</div>
	);
}
