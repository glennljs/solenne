import { useMutation } from "convex/react";
import { useState } from "react";
import { Text, View } from "react-native";

import { usePlanningWriteGate } from "@/billing/usePlanningWriteGate";
import { api } from "@/convex/api";
import { Button } from "@/design/primitives";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";
import {
	AssistantProposalCard,
	type MobileProposal,
} from "./AssistantProposalCard";

// Several pending proposals from one turn: a labeled stack of the same card, plus
// turn-wide "Confirm all" / "Reject all". Bulk confirms each proposal as
// originally proposed (per-card Edit handles edited confirms); rows drop out as
// the reactive pending query refreshes.
export const AssistantProposalGroup = ({
	proposals,
}: {
	proposals: MobileProposal[];
}) => {
	const confirmProposal = useMutation(api.assistant.confirmProposal);
	const rejectProposal = useMutation(api.assistant.rejectProposal);
	const { ensureCanWrite, handleWriteError } = usePlanningWriteGate();
	const [bulk, setBulk] = useState<null | "confirm" | "reject">(null);

	const runBulk = async (mode: "confirm" | "reject") => {
		if (mode === "confirm" && !ensureCanWrite("confirm_assistant_proposals")) {
			return;
		}
		setBulk(mode);
		const snapshot = [...proposals];
		for (const proposal of snapshot) {
			try {
				if (mode === "confirm") {
					await confirmProposal({ proposalId: proposal._id });
					trackEvent("ask_proposal_confirmed", { kind: proposal.kind });
				} else {
					await rejectProposal({ proposalId: proposal._id });
					trackEvent("ask_proposal_rejected", { kind: proposal.kind });
				}
			} catch (error) {
				if (mode === "confirm") {
					handleWriteError(error, "confirm_assistant_proposals");
				}
				// Leave the row for the user to retry individually.
			}
		}
		if (mode === "confirm") hapticSuccess();
		else hapticWarning();
		setBulk(null);
	};

	return (
		<View className="gap-2.5">
			<View className="flex-row items-center justify-between gap-2 px-0.5">
				<Text className="font-mono-medium text-[10px] tracking-[1.2px] uppercase text-espresso-50">
					{proposals.length} changes to review
				</Text>
				<View className="flex-row items-center gap-2">
					<Button
						size="sm"
						isLoading={bulk === "confirm"}
						disabled={bulk !== null}
						onPress={() => void runBulk("confirm")}
					>
						Confirm all
					</Button>
					<Button
						size="sm"
						variant="dangerGhost"
						isLoading={bulk === "reject"}
						disabled={bulk !== null}
						onPress={() => void runBulk("reject")}
					>
						Reject all
					</Button>
				</View>
			</View>
			{proposals.map((proposal) => (
				<AssistantProposalCard key={proposal._id} proposal={proposal} />
			))}
		</View>
	);
};
