import { useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
	AlertDialog,
	Avatar,
	Badge,
	Button,
	Card,
	IconButton,
	Input,
	Label,
	NativeDateTimePicker,
	Select,
	Separator,
	Sheet,
	StatusPill,
	Textarea,
	TypeBadge
} from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";

export const DesignGallery = () => {
	const sheetRef = useRef<SheetRef>(null);
	const [alertOpen, setAlertOpen] = useState(false);
	const [selectedType, setSelectedType] = useState("deadline");
	const [date, setDate] = useState(() => new Date("2026-05-04T09:00:00"));

	return (
		<ScrollView
			contentContainerStyle={styles.content}
			showsVerticalScrollIndicator={false}
			style={styles.scroll}
		>
			<GalleryHeader />

			<Card padding="lg" style={styles.section}>
				<Text style={typography.sectionTitle}>Buttons</Text>
				<View style={styles.subSection}>
					<Text style={styles.subLabel}>Filled</Text>
					<View style={styles.row}>
						<Button>Primary</Button>
						<Button variant="secondary">Secondary</Button>
						<Button variant="muted">Muted</Button>
					</View>
				</View>
				<View style={styles.subSection}>
					<Text style={styles.subLabel}>Quiet</Text>
					<View style={styles.row}>
						<Button variant="outline">Outline</Button>
						<Button variant="ghost">Ghost</Button>
						<Button variant="accent">Accent</Button>
					</View>
				</View>
				<View style={styles.subSection}>
					<Text style={styles.subLabel}>Destructive</Text>
					<View style={styles.row}>
						<Button variant="danger">Danger</Button>
						<Button variant="dangerGhost">Danger ghost</Button>
					</View>
				</View>
				<View style={styles.subSection}>
					<Text style={styles.subLabel}>Icon</Text>
					<View style={styles.row}>
						<IconButton accessibilityLabel="Open sheet" onPress={() => sheetRef.current?.present()}>
							<Text style={styles.iconGlyph}>+</Text>
						</IconButton>
						<IconButton accessibilityLabel="Filled icon" variant="solid">
							<Text style={[styles.iconGlyph, styles.iconGlyphInverse]}>+</Text>
						</IconButton>
						<IconButton accessibilityLabel="Ghost icon" variant="ghost">
							<Text style={styles.iconGlyph}>+</Text>
						</IconButton>
					</View>
				</View>
			</Card>

			<Card padding="lg" style={styles.section}>
				<Text style={typography.sectionTitle}>Form fields</Text>
				<View style={styles.field}>
					<Label>Email</Label>
					<Input placeholder="household@example.com" />
				</View>
				<View style={styles.field}>
					<Label>Notes</Label>
					<Textarea placeholder="Notes for the school pickup email." />
				</View>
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
				<NativeDateTimePicker label="Due date" value={date} onValueChange={setDate} />
			</Card>

			<Card padding="lg" style={styles.section}>
				<Text style={typography.sectionTitle}>Badges & status</Text>
				<View style={styles.subSection}>
					<Text style={styles.subLabel}>Tone</Text>
					<View style={styles.row}>
						<Badge>Neutral</Badge>
						<Badge tone="success">Success</Badge>
						<Badge tone="warning">Warning</Badge>
						<Badge tone="danger">Danger</Badge>
					</View>
				</View>
				<View style={styles.subSection}>
					<Text style={styles.subLabel}>Status pills</Text>
					<View style={styles.row}>
						<StatusPill>Neutral</StatusPill>
						<StatusPill tone="success">Ready</StatusPill>
						<StatusPill tone="warning">Review</StatusPill>
						<StatusPill tone="danger">Blocked</StatusPill>
					</View>
				</View>
				<View style={styles.subSection}>
					<Text style={styles.subLabel}>Item types</Text>
					<View style={styles.row}>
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
				</View>
			</Card>

			<Card padding="lg" style={styles.section}>
				<Text style={typography.sectionTitle}>Composed row</Text>
				<View style={styles.composedRow}>
					<Avatar initials="SL" />
					<View style={styles.composedCopy}>
						<Text style={styles.composedTitle}>Permission form due</Text>
						<Text style={typography.meta}>Reviewed from forwarded school email.</Text>
					</View>
					<TypeBadge itemType="deadline" />
				</View>
				<Separator />
				<View style={styles.composedActions}>
					<Button variant="outline" onPress={() => setAlertOpen(true)}>
						Open alert
					</Button>
					<Button variant="ghost" onPress={() => sheetRef.current?.present()}>
						Open sheet
					</Button>
				</View>
			</Card>

			<Sheet ref={sheetRef} title="Native sheet">
				<Text style={typography.body}>
					Bottom sheets will host mobile planning and selection workflows.
				</Text>
				<Button onPress={() => sheetRef.current?.dismiss()}>Done</Button>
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

const GalleryHeader = () => (
	<View style={styles.header}>
		<Text style={typography.eyebrow}>Design system</Text>
		<Text style={typography.title}>Native UI foundation</Text>
		<Text style={typography.body}>Temporary migration gallery for core Solenne primitives.</Text>
	</View>
);

const styles = StyleSheet.create({
	scroll: {
		backgroundColor: solenneColors.cream
	},
	content: {
		gap: solenneSpacing[4],
		paddingBottom: solenneSpacing[10],
		paddingHorizontal: solenneSpacing[5],
		paddingTop: solenneSpacing[3]
	},
	header: {
		gap: solenneSpacing[2],
		paddingBottom: solenneSpacing[2],
		paddingTop: solenneSpacing[2]
	},
	section: {
		gap: solenneSpacing[4]
	},
	subSection: {
		gap: solenneSpacing[2]
	},
	subLabel: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 11,
		letterSpacing: 0.6,
		textTransform: "uppercase"
	},
	row: {
		alignItems: "center",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: solenneSpacing[2]
	},
	field: {
		gap: solenneSpacing[2]
	},
	iconGlyph: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 20,
		lineHeight: 20
	},
	iconGlyphInverse: {
		color: solenneColors.surface
	},
	composedRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[3]
	},
	composedCopy: {
		flex: 1,
		gap: 2
	},
	composedTitle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 15,
		lineHeight: 20
	},
	composedActions: {
		flexDirection: "row",
		gap: solenneSpacing[2]
	}
});
