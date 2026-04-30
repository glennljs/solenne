import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
	AlertDialog,
	Avatar,
	Badge,
	Button,
	Card,
	IconButton,
	Input,
	NativeDateTimePicker,
	Select,
	Separator,
	Sheet,
	StatusPill,
	Textarea,
	TypeBadge
} from "@/design/primitives";
import { solenneColors, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";

export const DesignGallery = () => {
	const [sheetOpen, setSheetOpen] = useState(false);
	const [alertOpen, setAlertOpen] = useState(false);
	const [selectedType, setSelectedType] = useState("deadline");
	const [date, setDate] = useState(() => new Date("2026-05-04T09:00:00"));

	return (
		<ScrollView
			className="bg-cream"
			contentContainerStyle={styles.content}
			showsVerticalScrollIndicator={false}
		>
			<View style={styles.header}>
				<Text style={typography.eyebrow}>Design System</Text>
				<Text style={typography.title}>Native UI Foundation</Text>
				<Text style={typography.body}>
					Temporary migration gallery for core Solenne primitives.
				</Text>
			</View>

			<Card padding="lg" style={styles.section}>
				<Text style={typography.sectionTitle}>Buttons</Text>
				<View style={styles.wrap}>
					<Button>Primary</Button>
					<Button variant="secondary">Secondary</Button>
					<Button variant="outline">Outline</Button>
					<Button variant="ghost">Ghost</Button>
					<Button variant="muted">Muted</Button>
					<Button variant="accent">Accent</Button>
					<Button variant="danger">Danger</Button>
					<Button variant="dangerGhost">Danger Ghost</Button>
					<IconButton
						accessibilityLabel="Open sheet"
						onPress={() => setSheetOpen(true)}
					>
						<Text style={styles.iconText}>+</Text>
					</IconButton>
				</View>
			</Card>

			<Card padding="lg" style={styles.section}>
				<Text style={typography.sectionTitle}>Inputs</Text>
				<Input placeholder="household@example.com" />
				<Textarea placeholder="Notes for the school pickup email." />
				<Select
					label="Item type"
					options={[
						{ label: "Task", value: "task" },
						{ label: "Event", value: "event" },
						{ label: "Deadline", value: "deadline" }
					]}
					value={selectedType}
					onValueChange={setSelectedType}
				/>
				<NativeDateTimePicker
					label="Due date"
					value={date}
					onValueChange={setDate}
				/>
			</Card>

			<Card padding="lg" style={styles.section}>
				<Text style={typography.sectionTitle}>Badges and Status</Text>
				<View style={styles.wrap}>
					<Badge>Neutral</Badge>
					<Badge tone="success">Success</Badge>
					<Badge tone="warning">Warning</Badge>
					<Badge tone="danger">Danger</Badge>
				</View>
				<View style={styles.wrap}>
					<StatusPill>Neutral</StatusPill>
					<StatusPill tone="success">Ready</StatusPill>
					<StatusPill tone="warning">Review</StatusPill>
					<StatusPill tone="danger">Blocked</StatusPill>
				</View>
				<View style={styles.wrap}>
					<TypeBadge itemType="task" />
					<TypeBadge itemType="event" />
					<TypeBadge itemType="deadline" />
					<TypeBadge itemType="payment" />
					<TypeBadge itemType="form" />
					<TypeBadge itemType="pickup" />
					<TypeBadge itemType="bring" />
					<TypeBadge itemType="fyi" />
					<TypeBadge itemType="other" />
				</View>
			</Card>

			<Card padding="lg" style={styles.section}>
				<Text style={typography.sectionTitle}>Composed Row</Text>
				<View style={styles.row}>
					<Avatar initials="SL" />
					<View style={styles.rowCopy}>
						<Text style={styles.rowTitle}>Permission form due</Text>
						<Text style={typography.meta}>Reviewed from forwarded school email.</Text>
					</View>
					<TypeBadge itemType={selectedType === "deadline" ? "deadline" : "task"} />
				</View>
				<Separator />
				<Button variant="outline" onPress={() => setAlertOpen(true)}>
					Open Alert
				</Button>
			</Card>

			<Sheet open={sheetOpen} title="Native sheet" onOpenChange={setSheetOpen}>
				<Text style={typography.body}>
					Bottom sheets will host mobile planning and selection workflows.
				</Text>
				<Button onPress={() => setSheetOpen(false)}>Done</Button>
			</Sheet>

			<AlertDialog
				confirmLabel="Confirm"
				description="Native dialogs preserve the web intent while using mobile modal behavior."
				open={alertOpen}
				title="Alert dialog"
				onConfirm={() => setAlertOpen(false)}
				onOpenChange={setAlertOpen}
			/>
		</ScrollView>
	);
};

const styles = StyleSheet.create({
	content: {
		gap: solenneSpacing[4],
		padding: solenneSpacing[5],
		paddingBottom: solenneSpacing[8]
	},
	header: {
		gap: solenneSpacing[3],
		paddingVertical: solenneSpacing[4]
	},
	section: {
		gap: solenneSpacing[4]
	},
	wrap: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: solenneSpacing[2]
	},
	iconText: {
		color: solenneColors.espresso,
		fontSize: 24,
		fontWeight: "700"
	},
	row: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[3]
	},
	rowCopy: {
		flex: 1
	},
	rowTitle: {
		...typography.sectionTitle,
		fontSize: 15
	}
});
