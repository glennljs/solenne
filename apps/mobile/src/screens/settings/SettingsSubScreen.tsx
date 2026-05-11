import type { ReactNode } from "react";
import { ScrollView } from "react-native";

import { KeyboardAvoidingContainer } from "@/design/primitives/KeyboardAvoidingContainer";

type SettingsSubScreenProps = {
	children: ReactNode;
};

export const SettingsSubScreen = ({ children }: SettingsSubScreenProps) => (
	<KeyboardAvoidingContainer className="bg-cream flex-1">
		<ScrollView
			className="bg-cream flex-1"
			contentContainerClassName="gap-5 pb-[80px] px-4 pt-4"
			contentInsetAdjustmentBehavior="automatic"
			keyboardShouldPersistTaps="handled"
			showsVerticalScrollIndicator={false}
		>
			{children}
		</ScrollView>
	</KeyboardAvoidingContainer>
);
