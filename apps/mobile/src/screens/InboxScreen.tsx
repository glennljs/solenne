import { StyleSheet, Text, View } from "react-native";

import { solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";
import { demoCandidates, demoItems, demoSource, demoUser } from "@/demo/demoData";

import { InboxItemRow } from "./inbox/InboxItemRow";
import { RowMeta } from "./inbox/RowMeta";
import { UpcomingEventMeta } from "./inbox/UpcomingEventMeta";
import { CandidateSection } from "./inbox/CandidateSection";
import { FirstCandidateBanner } from "./inbox/FirstCandidateBanner";
import { ForwardingHint } from "./inbox/ForwardingHint";
import { InboxSection } from "./inbox/InboxSection";
import {
	FIRST_NAME_BY_USER_ID,
	groupDemoItems,
	formatRelativeDay,
	daysOverdue
} from "./inbox/inboxUtils";

export const InboxScreen = () => {
	const groups = groupDemoItems(demoItems);
	const hasCandidates = demoCandidates.length > 0;

	return (
		<View style={styles.screen}>
			<View style={styles.header}>
				<Text style={typography.eyebrow}>Today</Text>
				<Text style={typography.title}>Inbox</Text>
			</View>

			<ForwardingHint address={demoSource.forwardingAddress} />

			{hasCandidates ? (
				<>
					<FirstCandidateBanner firstName={demoUser.name.split(" ")[0]} />
					<CandidateSection candidates={demoCandidates} />
				</>
			) : null}

			<InboxSection
				title="Overdue"
				count={groups.overdue.length}
				tone="alert"
				icon="alert-triangle"
				emptyMessage="Nothing overdue."
			>
				{groups.overdue.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						meta={
							<>
								<RowMeta
									icon="calendar"
									tone="alert"
									label={formatRelativeDay(item.dueAt!)}
								/>
								<RowMeta
									icon="alert-circle"
									tone="alert"
									label={`${daysOverdue(item.dueAt!)}d overdue`}
								/>
							</>
						}
						actions={[
							{ key: "done", icon: "check", label: "Mark done", tone: "success" },
							{ key: "waiting", icon: "pause-circle", label: "Move to waiting" }
						]}
					/>
				))}
			</InboxSection>

			<InboxSection
				title="Needs action"
				count={groups.needsAction.length}
				tone="neutral"
				icon="clock"
				emptyMessage="Nothing needs action."
			>
				{groups.needsAction.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						meta={
							<RowMeta
								icon="calendar"
								label={item.dueAt ? formatRelativeDay(item.dueAt) : "No date"}
							/>
						}
						actions={[
							{ key: "done", icon: "check", label: "Mark done", tone: "success" },
							{ key: "waiting", icon: "pause-circle", label: "Move to waiting" }
						]}
					/>
				))}
			</InboxSection>

			<InboxSection
				title="Upcoming events"
				count={groups.upcoming.length}
				tone="neutral"
				icon="calendar"
				emptyMessage="No events coming up."
			>
				{groups.upcoming.map((item) => (
					<InboxItemRow
						key={item._id}
						item={item}
						meta={<UpcomingEventMeta item={item} />}
					/>
				))}
			</InboxSection>

			<InboxSection
				title="Waiting on"
				count={groups.waiting.length}
				tone="muted"
				icon="pause-circle"
				emptyMessage="Nothing blocked right now."
			>
				{groups.waiting.map((item) => {
					const ownerLabel = item.ownerUserId
						? FIRST_NAME_BY_USER_ID[item.ownerUserId]
						: undefined;
					return (
						<InboxItemRow
							key={item._id}
							item={item}
							hideAssignee
							meta={
								<RowMeta
									icon="pause-circle"
									label={ownerLabel ? `Waiting on ${ownerLabel}` : "Blocked"}
								/>
							}
							actions={[{ key: "reopen", icon: "rotate-ccw", label: "Reopen" }]}
						/>
					);
				})}
			</InboxSection>
		</View>
	);
};

const styles = StyleSheet.create({
	screen: {
		gap: solenneSpacing[5]
	},
	header: {
		gap: solenneSpacing[1]
	}
});
