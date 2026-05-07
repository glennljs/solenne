import { useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";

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
import { typography } from "@/design/typography";

import { GalleryHeader } from "./GalleryHeader";

export const DesignGallery = () => {
	const sheetRef = useRef<SheetRef>(null);
	const [alertOpen, setAlertOpen] = useState(false);
	const [selectedType, setSelectedType] = useState("deadline");
	const [date, setDate] = useState(() => new Date("2026-05-04T09:00:00"));

	return (
		<ScrollView
			className="bg-cream"
			contentContainerClassName="gap-4 pb-10 px-5 pt-3"
			showsVerticalScrollIndicator={false}
		>
			<GalleryHeader />

			<Card padding="lg" className="gap-4">
				<Text style={typography.sectionTitle}>Buttons</Text>
				<View className="gap-2">
					<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">Filled</Text>
					<View className="items-center flex-row flex-wrap gap-2">
						<Button>Primary</Button>
						<Button variant="secondary">Secondary</Button>
						<Button variant="muted">Muted</Button>
					</View>
				</View>
				<View className="gap-2">
					<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">Quiet</Text>
					<View className="items-center flex-row flex-wrap gap-2">
						<Button variant="outline">Outline</Button>
						<Button variant="ghost">Ghost</Button>
						<Button variant="accent">Accent</Button>
					</View>
				</View>
				<View className="gap-2">
					<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">Destructive</Text>
					<View className="items-center flex-row flex-wrap gap-2">
						<Button variant="danger">Danger</Button>
						<Button variant="dangerGhost">Danger ghost</Button>
					</View>
				</View>
				<View className="gap-2">
					<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">Icon</Text>
					<View className="items-center flex-row flex-wrap gap-2">
						<IconButton accessibilityLabel="Open sheet" onPress={() => sheetRef.current?.present()}>
							<Text className="text-espresso font-body-bold text-[20px] leading-[20px]">+</Text>
						</IconButton>
						<IconButton accessibilityLabel="Filled icon" variant="solid">
							<Text className="text-espresso font-body-bold text-[20px] leading-[20px] text-surface">+</Text>
						</IconButton>
						<IconButton accessibilityLabel="Ghost icon" variant="ghost">
							<Text className="text-espresso font-body-bold text-[20px] leading-[20px]">+</Text>
						</IconButton>
					</View>
				</View>
			</Card>

			<Card padding="lg" className="gap-4">
				<Text style={typography.sectionTitle}>Form fields</Text>
				<View className="gap-2">
					<Label>Email</Label>
					<Input placeholder="household@example.com" />
				</View>
				<View className="gap-2">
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

			<Card padding="lg" className="gap-4">
				<Text style={typography.sectionTitle}>Badges & status</Text>
				<View className="gap-2">
					<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">Tone</Text>
					<View className="items-center flex-row flex-wrap gap-2">
						<Badge>Neutral</Badge>
						<Badge tone="success">Success</Badge>
						<Badge tone="warning">Warning</Badge>
						<Badge tone="danger">Danger</Badge>
					</View>
				</View>
				<View className="gap-2">
					<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">Status pills</Text>
					<View className="items-center flex-row flex-wrap gap-2">
						<StatusPill>Neutral</StatusPill>
						<StatusPill tone="success">Ready</StatusPill>
						<StatusPill tone="warning">Review</StatusPill>
						<StatusPill tone="danger">Blocked</StatusPill>
					</View>
				</View>
				<View className="gap-2">
					<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">Item types</Text>
					<View className="items-center flex-row flex-wrap gap-2">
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

			<Card padding="lg" className="gap-4">
				<Text style={typography.sectionTitle}>Composed row</Text>
				<View className="items-center flex-row gap-3">
					<Avatar initials="SL" />
					<View className="flex-1 gap-[2px]">
						<Text className="text-espresso font-body-bold text-[15px] leading-[20px]">Permission form due</Text>
						<Text style={typography.meta}>Reviewed from forwarded school email.</Text>
					</View>
					<TypeBadge itemType="deadline" />
				</View>
				<Separator />
				<View className="flex-row gap-2">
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
