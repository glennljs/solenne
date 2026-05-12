import type { Id } from "@convex/_generated/dataModel";
import clsx from "clsx";
import { View } from "react-native";

import { Badge, Button } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";

import { SettingsRow } from "./SettingsRow";

type PendingInviteRowProps = {
	busy: boolean;
	duplicate: boolean;
	email?: string;
	expiresAt: number;
	inviteId: Id<"invites">;
	onResend: (inviteId: Id<"invites">) => void;
	onRevoke: (inviteId: Id<"invites">) => void;
};

export const PendingInviteRow = ({
	busy,
	duplicate,
	email,
	expiresAt,
	inviteId,
	onResend,
	onRevoke,
}: PendingInviteRowProps) => (
	<View
		style={
			duplicate
				? { backgroundColor: mixColor(solenneColors.typePayment, 0.08) }
				: undefined
		}
		className={clsx("bg-transparent", duplicate && "bg-transparent")}
	>
		<View className="bg-transparent">
			<SettingsRow
				icon="clock"
				iconBackground={mixColor(solenneColors.typePayment, 0.16)}
				iconColor={solenneColors.typePayment}
				label={email ?? "Invite by link"}
				description={`Expires ${new Date(expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
				rightSlot={<Badge tone="warning">pending</Badge>}
			/>
		</View>
		<View className="flex-row gap-2 pb-3 px-3">
			<Button
				disabled={busy}
				isLoading={busy}
				size="sm"
				className="flex-1"
				variant="outline"
				onPress={() => {
					void onResend(inviteId);
				}}
			>
				Resend
			</Button>
			<Button
				disabled={busy}
				size="sm"
				className="flex-1"
				variant="dangerGhost"
				onPress={() => {
					void onRevoke(inviteId);
				}}
			>
				Revoke
			</Button>
		</View>
	</View>
);
