import { StyleSheet, View } from "react-native";

import { Button } from "@/design/primitives";
import { solenneSpacing } from "@/design/tokens";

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
	saving
}: SheetActionsProps) => (
	<View style={styles.sheetActions}>
		<Button
			disabled={saving}
			size="sm"
			style={styles.sheetAction}
			variant="ghost"
			onPress={onCancel}
		>
			Cancel
		</Button>
		<Button
			disabled={disabled}
			isLoading={saving}
			size="sm"
			style={styles.sheetAction}
			onPress={() => {
				void onSave();
			}}
		>
			{saveLabel}
		</Button>
	</View>
);

const styles = StyleSheet.create({
	sheetActions: {
		flexDirection: "row",
		gap: solenneSpacing[3],
		justifyContent: "flex-end"
	},
	sheetAction: {
		flex: 1
	}
});
