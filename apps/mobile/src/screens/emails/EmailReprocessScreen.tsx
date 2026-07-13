import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fontFamilies } from "@/design/fonts";

import { EmailReprocessForm } from "./EmailReprocessForm";
import {
	consumeReprocessResolver,
	discardReprocessResolver,
} from "./reprocessRouteResolvers";

// Guidance form for guided email reprocessing, presented as a native form
// sheet over the email detail screen (gorhom bottom sheets don't present
// reliably from pushed native-stack screens under NativeTabs). On submit the
// collected guidance is handed back through the one-shot resolver, and the
// email detail screen runs the actual reprocess call. The sheet uses
// fitToContents detents, so this screen must keep an intrinsic height —
// no flex-1.
export const EmailReprocessScreen = () => {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { resolverId } = useLocalSearchParams<{ resolverId?: string }>();
	const [guidance, setGuidance] = useState("");

	// If the user backs out (swipe-down or Cancel) without submitting, drop the
	// registered resolver. A submit already consumed it, making this a no-op.
	useEffect(() => {
		return () => discardReprocessResolver(resolverId);
	}, [resolverId]);

	const close = () => {
		if (router.canGoBack()) router.back();
	};

	return (
		<View
			className="bg-cream gap-4 px-5 pt-5"
			style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
		>
			<Text
				style={[{ fontFamily: fontFamilies.displayBold }]}
				className="text-espresso text-[20px] tracking-[-0.2px] leading-[26px]"
			>
				Reprocess email
			</Text>
			<EmailReprocessForm
				guidance={guidance}
				submitting={false}
				onGuidanceChange={setGuidance}
				onSubmit={() => {
					const resolver = consumeReprocessResolver(resolverId);
					resolver?.(guidance.trim());
					close();
				}}
				onCancel={close}
			/>
		</View>
	);
};
