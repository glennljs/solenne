import { View } from "react-native";

import { Button } from "@/design/primitives";
import type { CreateTaskSheetHousehold } from "./CreateTaskSheetEditorTypes";
import { CreateTaskSheetFlagForm } from "./CreateTaskSheetFlagForm";
import type { CreateTaskSheetRequest } from "./CreateTaskSheetSession";

type CreateTaskSheetFooterProps = {
	request: CreateTaskSheetRequest;
	household: CreateTaskSheetHousehold;
	status?: string;
	hasChanges: boolean;
	showFlagForm: boolean;
	flagCategory: string | null;
	flagComment: string;
	isEditing: boolean;
	isCandidate: boolean;
	isSaving: boolean;
	onSave: () => Promise<void>;
	onApproveCandidate: () => Promise<void>;
	onDismissCandidate: () => Promise<void>;
	onFlagCategoryChange: (category: string) => void;
	onFlagCommentChange: (comment: string) => void;
	onShowFlagFormChange: (show: boolean) => void;
	onFlagCandidate: () => Promise<void>;
	onDismissItem: () => Promise<void>;
	onMarkDone: () => Promise<void>;
	onMoveToWaiting: () => Promise<void>;
	onReopen: () => Promise<void>;
};

export const CreateTaskSheetFooter = ({
	request,
	household,
	status,
	hasChanges,
	showFlagForm,
	flagCategory,
	flagComment,
	isEditing,
	isCandidate,
	isSaving,
	onSave,
	onApproveCandidate,
	onDismissCandidate,
	onFlagCategoryChange,
	onFlagCommentChange,
	onShowFlagFormChange,
	onFlagCandidate,
	onDismissItem,
	onMarkDone,
	onMoveToWaiting,
	onReopen,
}: CreateTaskSheetFooterProps) => {
	if (isCandidate) {
		return (
			<View className="gap-3 border-t border-oat pt-4">
				<View className="flex-row gap-2">
					{hasChanges ? (
						<View className="flex-1">
							<Button
								disabled={isSaving}
								variant="outline"
								onPress={() => {
									void onSave();
								}}
							>
								Save changes
							</Button>
						</View>
					) : null}
					<View className="flex-1">
						<Button
							isLoading={isSaving}
							onPress={() => {
								void onApproveCandidate();
							}}
						>
							Approve
						</Button>
					</View>
				</View>
				{showFlagForm ? (
					<CreateTaskSheetFlagForm
						category={flagCategory}
						comment={flagComment}
						isSaving={isSaving}
						onCategoryChange={onFlagCategoryChange}
						onCommentChange={onFlagCommentChange}
						onCancel={() => onShowFlagFormChange(false)}
						onSubmit={() => {
							void onFlagCandidate();
						}}
					/>
				) : (
					<View className="flex-row justify-center gap-3">
						<Button
							disabled={isSaving}
							size="sm"
							variant="dangerGhost"
							onPress={() => {
								void onDismissCandidate();
							}}
						>
							Dismiss
						</Button>
						<Button
							disabled={isSaving}
							size="sm"
							variant="ghost"
							onPress={() => onShowFlagFormChange(true)}
						>
							Flag as incorrect
						</Button>
					</View>
				)}
			</View>
		);
	}

	if (request.mode === "item") {
		const isDone = status === "done";
		const isWaiting = status === "waiting";

		return (
			<View className="gap-3 border-t border-oat pt-4">
				{hasChanges ? (
					<Button
						isLoading={isSaving}
						onPress={() => {
							void onSave();
						}}
					>
						Save changes
					</Button>
				) : null}

				<View className="flex-row gap-2">
					{isDone || isWaiting ? (
						<View className="flex-1">
							<Button
								disabled={isSaving}
								variant="outline"
								onPress={() => {
									void onReopen();
								}}
							>
								Reopen
							</Button>
						</View>
					) : (
						<>
							<View className="flex-1">
								<Button
									disabled={isSaving}
									onPress={() => {
										void onMarkDone();
									}}
								>
									Mark done
								</Button>
							</View>
							<View className="flex-1">
								<Button
									disabled={isSaving}
									variant="outline"
									onPress={() => {
										void onMoveToWaiting();
									}}
								>
									Move to waiting
								</Button>
							</View>
						</>
					)}
				</View>

				<Button
					disabled={isSaving}
					size="sm"
					variant="dangerGhost"
					onPress={() => {
						void onDismissItem();
					}}
				>
					Dismiss item
				</Button>
			</View>
		);
	}

	return (
		<View className="border-t border-oat pt-4">
			<Button
				disabled={request.mode === "create" && !household}
				isLoading={isSaving}
				onPress={() => {
					void onSave();
				}}
			>
				{isEditing ? "Save changes" : "Create item"}
			</Button>
		</View>
	);
};
