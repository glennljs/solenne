import { View } from "react-native";

import { Button } from "@/design/primitives";

import type { CreateTaskSheetRequest } from "./CreateTaskSheetSession";
import type { CreateTaskSheetHousehold } from "./CreateTaskSheetEditorTypes";

type CreateTaskSheetFooterProps = {
	request: CreateTaskSheetRequest;
	household: CreateTaskSheetHousehold;
	isEditing: boolean;
	isCandidate: boolean;
	isSaving: boolean;
	onSave: () => Promise<void>;
	onApproveCandidate: () => Promise<void>;
	onDismissCandidate: () => Promise<void>;
};

export const CreateTaskSheetFooter = ({
	request,
	household,
	isEditing,
	isCandidate,
	isSaving,
	onSave,
	onApproveCandidate,
	onDismissCandidate,
}: CreateTaskSheetFooterProps) => {
	if (isCandidate) {
		return (
			<View className="gap-2">
				<Button
					isLoading={isSaving}
					onPress={() => {
						void onApproveCandidate();
					}}
				>
					Add to calendar
				</Button>
				<Button
					disabled={isSaving}
					variant="dangerGhost"
					onPress={() => {
						void onDismissCandidate();
					}}
				>
					Dismiss
				</Button>
			</View>
		);
	}

	return (
		<Button
			disabled={request.mode === "create" && !household}
			isLoading={isSaving}
			onPress={() => {
				void onSave();
			}}
		>
			{isEditing ? "Save changes" : "Create item"}
		</Button>
	);
};
