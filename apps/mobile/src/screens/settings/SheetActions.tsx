import { View } from "react-native";

import { Button } from "@/design/primitives";

type SheetActionsProps = {
	disabled?: boolean;
	onCancel: () => void;
	onSave: () => void;
	saveLabel?: string;
	saving?: boolean;
};

export const SheetActions = ({
	disabled,
	onCancel,
	onSave,
	saveLabel = "Save",
	saving,
}: SheetActionsProps) => (
	<View className="flex-row gap-3 justify-end">
		<Button
			disabled={saving}
			size="sm"
			className="flex-1"
			variant="ghost"
			onPress={onCancel}
		>
			Cancel
		</Button>
		<Button
			disabled={disabled}
			isLoading={saving}
			size="sm"
			className="flex-1"
			onPress={() => {
				void onSave();
			}}
		>
			{saveLabel}
		</Button>
	</View>
);
