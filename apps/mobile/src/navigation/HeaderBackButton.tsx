import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

// Replaces the native back button title (`headerBackTitle`). On expo-router 55
// + react-native-screens 4.23 + Fabric, the title is set on the *previous*
// screen's `UINavigationItem.backButtonTitle` inside `configureBackItem`
// (RNSScreenStackHeaderConfig.mm). That call is gated by
// `updateViewControllerIfNeeded`, which skips when the new screen's VC isn't
// yet `nav.topViewController`. On the first push the ordering happens to work;
// on subsequent pushes the recycled HeaderConfig fires `updateProps` before
// `RNSScreenStack.setViewControllers:` finishes, so the guard fails and
// `backButtonTitle` is never set — the user sees just `<` until any re-render
// (Convex query, scroll, tap) triggers another `updateProps`. There is no
// native-side retry when the VC later becomes top. Rendering the back button
// as React content via `headerLeft` (with `headerBackVisible: false`)
// sidesteps the UIKit codepath entirely.
type HeaderBackButtonProps = {
	title: string;
};

export const HeaderBackButton = ({ title }: HeaderBackButtonProps) => {
	const router = useRouter();
	return (
		<Pressable
			accessibilityLabel={`Back to ${title}`}
			accessibilityRole="button"
			hitSlop={12}
			onPress={() => router.back()}
			style={({ pressed }) => ({ opacity: pressed ? 0.55 : 1 })}
		>
			<View style={{ alignItems: "center", flexDirection: "row" }}>
				<Feather
					color={solenneColors.sageDark}
					name="chevron-left"
					size={28}
					style={{ marginLeft: -6, marginRight: -2 }}
				/>
				<Text
					numberOfLines={1}
					style={{
						color: solenneColors.sageDark,
						fontFamily: fontFamilies.bodyRegular,
						fontSize: 17,
					}}
				>
					{title}
				</Text>
			</View>
		</Pressable>
	);
};
