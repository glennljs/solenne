import { Feather } from "@expo/vector-icons";
import { getDraftDateLabel } from "@solenne/planning";
import { Text, View } from "react-native";

import { Button, TypeBadge } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import type { KidTag } from "@/lib/kidTags";
import { KidTagChip } from "./KidTagChip";
import type { QuickCreateDraftValue } from "./TaskSession";

type TaskDraftListProps = {
	drafts: QuickCreateDraftValue[];
	createdIndices: ReadonlySet<number>;
	busy: boolean;
	kids?: KidTag[];
	onEditDraft: (index: number) => void;
	onAddAll: () => void;
};

// Stacked draft cards shown when quick-create parses 2+ drafts (create mode). The
// visual language mirrors web's QuickCreateDraftList / the candidate queue rows so
// the review vocabulary is identical across capture paths. "Add all" commits the
// remaining drafts; "Edit" hands one draft to the manual form for review first.
export const TaskDraftList = ({
	drafts,
	createdIndices,
	busy,
	kids,
	onEditDraft,
	onAddAll,
}: TaskDraftListProps) => {
	const remaining = drafts.length - createdIndices.size;
	const allCreated = remaining <= 0;
	const activeKids = kids ?? [];

	return (
		<View className="gap-3">
			<View className="gap-2">
				{drafts.map((draft, index) => {
					const date = getDraftDateLabel(draft);
					const created = createdIndices.has(index);
					const kid = draft.kidId
						? activeKids.find((entry) => entry._id === draft.kidId)
						: undefined;
					return (
						<View
							// biome-ignore lint/suspicious/noArrayIndexKey: drafts are a stable parse snapshot
							key={index}
							className="flex-row items-center gap-3 rounded-lg border px-3 py-2.5"
							style={{
								borderColor: created
									? mixColor(solenneColors.sage, 0.4)
									: solenneColors.oat,
								backgroundColor: created
									? mixColor(solenneColors.sage, 0.06)
									: solenneColors.surface,
							}}
						>
							<TypeBadge itemType={draft.type} />

							<View className="flex-1 gap-0.5">
								<Text
									numberOfLines={1}
									className="text-espresso font-body-medium text-[14px] leading-[19px]"
								>
									{draft.title || "Untitled"}
								</Text>
								<View className="flex-row flex-wrap items-center gap-2">
									{date ? (
										<View className="flex-row items-center gap-1">
											<Feather
												name="calendar"
												size={11}
												color={solenneColors.espresso50}
											/>
											<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
												{date}
											</Text>
										</View>
									) : null}
									{kid ? <KidTagChip kid={kid} /> : null}
									{draft.requiresReview ? (
										<View className="flex-row items-center gap-1">
											<Feather
												name="alert-triangle"
												size={11}
												color={solenneColors.typeDeadline}
											/>
											<Text
												className="font-body text-[12px] leading-[16px]"
												style={{ color: solenneColors.typeDeadline }}
											>
												Needs review
											</Text>
										</View>
									) : null}
								</View>
							</View>

							{created ? (
								<Text className="text-sage-dark font-body-medium text-[12px] leading-[16px]">
									Added
								</Text>
							) : (
								<Button
									size="sm"
									variant="muted"
									disabled={busy}
									leadingIcon={
										<Feather
											name="edit-2"
											size={12}
											color={solenneColors.espresso50}
										/>
									}
									onPress={() => onEditDraft(index)}
								>
									Edit
								</Button>
							)}
						</View>
					);
				})}
			</View>

			<Button isLoading={busy} disabled={allCreated} onPress={onAddAll}>
				{allCreated ? "All added" : `Add all (${remaining})`}
			</Button>
		</View>
	);
};
