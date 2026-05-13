import { api } from "@convex/_generated/api";
import { Link } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { Check, Copy, UserPlus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";

export type ChecklistStepKey =
	| "forwarding"
	| "first_email"
	| "first_approval"
	| "invite";

type ChecklistStep = {
	key: ChecklistStepKey;
	label: string;
	hint: string;
	done: boolean;
};

type ActivationChecklistProps = {
	forwardingAddress?: string;
	hasReceivedEmail: boolean;
	hasApprovedItem: boolean;
	hasHouseholdPartner: boolean;
	onDismiss: () => void;
};

export const ActivationChecklist = ({
	forwardingAddress,
	hasReceivedEmail,
	hasApprovedItem,
	hasHouseholdPartner,
	onDismiss,
}: ActivationChecklistProps) => {
	const dismiss = useMutation(api.users.dismissActivationChecklist);
	const [copied, setCopied] = useState(false);

	const steps = useMemo<ChecklistStep[]>(
		() => [
			{
				key: "forwarding",
				label: "Set up your forwarding address",
				hint: "Done — your address is ready above.",
				done: Boolean(forwardingAddress),
			},
			{
				key: "first_email",
				label: "Forward your first email",
				hint: "Try a permission slip or fee notice.",
				done: hasReceivedEmail,
			},
			{
				key: "first_approval",
				label: "Approve your first item",
				hint: "Solenne suggests; you decide.",
				done: hasApprovedItem,
			},
			{
				key: "invite",
				label: "Invite your partner",
				hint: "Same inbox, both accounts.",
				done: hasHouseholdPartner,
			},
		],
		[forwardingAddress, hasApprovedItem, hasHouseholdPartner, hasReceivedEmail],
	);

	const completedCount = steps.filter((step) => step.done).length;
	const total = steps.length;
	const seenCompletionsRef = useRef<Set<ChecklistStepKey>>(
		new Set(steps.filter((step) => step.done).map((step) => step.key)),
	);

	useEffect(() => {
		for (const step of steps) {
			if (step.done && !seenCompletionsRef.current.has(step.key)) {
				seenCompletionsRef.current.add(step.key);
				trackEvent("activation_checklist_step_completed", { step: step.key });
			}
		}
	}, [steps]);

	const handleDismiss = () => {
		void dismiss({});
		trackEvent("activation_checklist_dismissed", { completedCount });
		onDismiss();
	};

	const handleCopy = () => {
		if (!forwardingAddress) return;
		navigator.clipboard
			.writeText(forwardingAddress)
			.then(() => {
				trackEvent("forwarding_address_copied", {
					kind: "address",
					source: "inbox",
				});
				setCopied(true);
				window.setTimeout(() => setCopied(false), 2000);
			})
			.catch(() => {});
	};

	return (
		<div className="rounded-2xl border border-sage/30 bg-surface px-5 py-4">
			<div className="flex items-start justify-between gap-3">
				<div>
					<p className="m-0 font-mono text-[10px] font-medium uppercase tracking-[1.4px] text-sage-dark">
						Get started · {completedCount} of {total}
					</p>
					<p className="m-0 mt-0.5 font-display text-base font-semibold text-espresso">
						Set up Solenne
					</p>
				</div>
				<button
					type="button"
					onClick={handleDismiss}
					aria-label="Dismiss checklist"
					className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-espresso-50 transition-colors hover:bg-sage/12 hover:text-espresso"
				>
					<X className="h-3.5 w-3.5" />
				</button>
			</div>

			<div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-sage/12">
				<div
					className="h-full rounded-full bg-sage transition-[width]"
					style={{ width: `${(completedCount / total) * 100}%` }}
				/>
			</div>

			<ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
				{steps.map((step) => (
					<ChecklistRow
						key={step.key}
						step={step}
						forwardingAddress={forwardingAddress}
						copied={copied}
						onCopy={handleCopy}
					/>
				))}
			</ul>
		</div>
	);
};

type ChecklistRowProps = {
	step: ChecklistStep;
	forwardingAddress?: string;
	copied: boolean;
	onCopy: () => void;
};

const ChecklistRow = ({
	step,
	forwardingAddress,
	copied,
	onCopy,
}: ChecklistRowProps) => {
	const renderAction = () => {
		if (step.done) return null;
		if (step.key === "first_email" && forwardingAddress) {
			return (
				<button
					type="button"
					onClick={onCopy}
					className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-none bg-sage/12 px-3 py-1 text-xs font-medium text-sage-dark transition-colors hover:bg-sage/20"
				>
					{copied ? (
						<>
							<Check className="h-3 w-3" />
							Copied
						</>
					) : (
						<>
							<Copy className="h-3 w-3" />
							Copy address
						</>
					)}
				</button>
			);
		}
		if (step.key === "invite") {
			return (
				<Link
					to="/settings"
					search={{ tab: "household" }}
					className="flex shrink-0 items-center gap-1.5 rounded-full bg-sage/12 px-3 py-1 text-xs font-medium text-sage-dark no-underline transition-colors hover:bg-sage/20"
				>
					<UserPlus className="h-3 w-3" />
					Invite
				</Link>
			);
		}
		return null;
	};

	return (
		<li className="flex items-start gap-3">
			<span
				className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full ${
					step.done ? "bg-sage" : "border border-espresso/22 bg-transparent"
				}`}
			>
				{step.done ? <Check className="h-2.5 w-2.5 text-surface" /> : null}
			</span>
			<div className="min-w-0 flex-1">
				<p
					className={`m-0 text-sm font-medium leading-5 ${
						step.done ? "text-espresso-50 line-through" : "text-espresso"
					}`}
				>
					{step.label}
				</p>
				{!step.done ? (
					<p className="m-0 mt-0.5 text-xs text-espresso-50">{step.hint}</p>
				) : null}
			</div>
			{renderAction()}
		</li>
	);
};
