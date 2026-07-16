import { Feather } from "@expo/vector-icons";
import clsx from "clsx";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import {
	isContactsAvailable,
	presentAddForwardingContact,
} from "@/lib/contacts";
import { hapticSelection } from "@/lib/haptics";

type AddToContactsButtonProps = {
	forwardingAddress: string;
	source: string;
	className?: string;
};

export const AddToContactsButton = ({
	forwardingAddress,
	source,
	className,
}: AddToContactsButtonProps) => {
	const [showFallback, setShowFallback] = useState(false);

	// Feature-detect the native module: hide entirely rather than error when the
	// Contacts module isn't in this build (e.g. Expo Go / missing native module).
	if (!isContactsAvailable()) return null;

	const handlePress = () => {
		hapticSelection();
		void presentAddForwardingContact(forwardingAddress).then((result) => {
			if (result === "created") {
				trackEvent("forwarding_contact_saved", { source });
				return;
			}
			// "cancelled": the user dismissed the native form — nothing to do.
			if (result === "cancelled") return;
			// "failed" | "unavailable": surface a manual fallback, never trap.
			setShowFallback(true);
		});
	};

	return (
		<View className={clsx("gap-1.5", className)}>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel="Save Solenne to your contacts"
				onPress={handlePress}
				style={{ backgroundColor: mixColor(solenneColors.sage, 0.12) }}
				className="items-center rounded-full flex-row gap-[6px] px-3 py-[6px] self-start"
			>
				<Feather name="user-plus" size={14} color={solenneColors.sageDark} />
				<Text className="text-sage-dark font-body-medium text-[12px] leading-[16px]">
					Add to contacts
				</Text>
			</Pressable>
			{showFallback ? (
				<Text className="text-espresso-50 font-body text-[12px] leading-[17px]">
					We couldn't open your contacts. You can add{" "}
					<Text className="font-body-medium text-espresso-75">
						{forwardingAddress}
					</Text>{" "}
					manually as a contact called Solenne.
				</Text>
			) : null}
		</View>
	);
};
