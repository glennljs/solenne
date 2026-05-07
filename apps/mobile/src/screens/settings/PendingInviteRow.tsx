import type { Id } from "@convex/_generated/dataModel";
import { StyleSheet, View } from "react-native";

import { Badge, Button } from "@/design/primitives";
import { mixColor, solenneColors, solenneSpacing } from "@/design/tokens";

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
	onRevoke
}: PendingInviteRowProps) => (
	<View style={[styles.pendingInvite, duplicate ? styles.pendingInviteDuplicate : null]}>
		<View style={styles.pendingInviteBody}>
			<SettingsRow
				icon="clock"
				iconBackground={mixColor(solenneColors.typePayment, 0.16)}
				iconColor={solenneColors.typePayment}
				label={email ?? "Invite by link"}
				description={`Expires ${new Date(expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
				rightSlot={<Badge tone="warning">pending</Badge>}
			/>
		</View>
		<View style={styles.inviteActions}>
			<Button
				disabled={busy}
				isLoading={busy}
				size="sm"
				style={styles.inviteAction}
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
				style={styles.inviteAction}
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

const styles = StyleSheet.create({
	pendingInvite: {
		backgroundColor: "transparent"
	},
	pendingInviteDuplicate: {
		backgroundColor: mixColor(solenneColors.typePayment, 0.08)
	},
	pendingInviteBody: {
		backgroundColor: "transparent"
	},
	inviteActions: {
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingBottom: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3]
	},
	inviteAction: {
		flex: 1
	}
});
