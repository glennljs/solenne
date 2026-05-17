import { CheckCircle2 } from "lucide-react";
import { Wordmark, CtaButton } from "../shared";

function IMessageBubbles({ scale = "md" }: { scale?: "sm" | "md" | "lg" }) {
	const bubbles: { who: "them" | "me"; text: string }[] = [
		{ who: "them", text: "did you sign Maya's permission slip??" },
		{ who: "me", text: "I thought YOU were doing it 😬" },
		{ who: "them", text: "field trip is TODAY" },
		{ who: "me", text: "..." },
	];
	const text = scale === "lg" ? "text-[28px]" : scale === "md" ? "text-[22px]" : "text-base";
	const pad = scale === "lg" ? "px-6 py-4" : scale === "md" ? "px-5 py-3" : "px-4 py-2.5";
	return (
		<div className="flex flex-col gap-2.5">
			{bubbles.map((b, i) => (
				<div
					key={i}
					className={`flex ${b.who === "me" ? "justify-end" : "justify-start"}`}
				>
					<div
						className={`max-w-[80%] rounded-3xl leading-snug ${pad} ${text} ${
							b.who === "me"
								? "bg-[#2C82F9] text-white"
								: "bg-[#E9E9EB] text-espresso"
						}`}
					>
						{b.text}
					</div>
				</div>
			))}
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
			<h1 className="mt-5 font-display text-[44px] font-medium leading-[1.02] tracking-tight text-espresso">
				Stop the{" "}
				<span className="italic text-sage">"I thought you were handling it"</span>{" "}
				texts.
			</h1>
			<div className="mt-5 flex-1 rounded-[2rem] border border-oat bg-surface p-5 shadow-lg">
				<div className="mx-auto mb-3 flex flex-col items-center gap-1">
					<div className="flex h-10 w-10 items-center justify-center rounded-full bg-oat text-sm font-medium text-espresso-75">
						D
					</div>
					<p className="m-0 text-xs font-medium text-espresso">Dad</p>
				</div>
				<IMessageBubbles scale="sm" />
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
			<h1 className="mt-12 font-display text-[72px] font-medium leading-[1.05] tracking-tight text-espresso">
				Stop the{" "}
				<span className="italic text-sage">
					"I thought you were handling it"
				</span>{" "}
				texts.
			</h1>
			<div className="mt-12 flex-1 rounded-[2.5rem] border border-oat bg-surface p-8 shadow-lg">
				<div className="mb-6 flex flex-col items-center gap-2">
					<div className="flex h-16 w-16 items-center justify-center rounded-full bg-oat text-xl font-medium text-espresso-75">
						D
					</div>
					<p className="m-0 text-base font-medium text-espresso">Dad</p>
				</div>
				<IMessageBubbles scale="lg" />
			</div>
			<div className="mt-12 flex flex-col gap-5">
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
			<div className="flex w-[480px] flex-col justify-between pr-8">
				<Wordmark size="sm" />
				<h1 className="font-display text-[38px] font-medium leading-[1.0] tracking-tight text-espresso">
					Stop the{" "}
					<span className="italic text-sage">"I thought you were handling it"</span>{" "}
					texts.
				</h1>
				<div className="flex items-end justify-between gap-3">
					<p className="text-sm leading-snug text-espresso-75">
						One shared list. Both phones in sync.
					</p>
					<CtaButton size="sm" />
				</div>
			</div>
			<div className="flex-1 rounded-3xl border border-oat bg-surface p-5 shadow-lg">
				<div className="mb-3 flex flex-col items-center gap-1">
					<div className="flex h-10 w-10 items-center justify-center rounded-full bg-oat text-sm font-medium text-espresso-75">
						D
					</div>
					<p className="m-0 text-xs font-medium text-espresso">Dad</p>
				</div>
				<IMessageBubbles scale="sm" />
			</div>
		</div>
	);
}
