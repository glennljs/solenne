import * as AppleAuthentication from "expo-apple-authentication";
import { ActivityIndicator, Platform, Pressable, Text } from "react-native";
import Svg, { Path } from "react-native-svg";

const APPLE_BUTTON_HEIGHT = 48;
const APPLE_BUTTON_CORNER_RADIUS = 8;

const AppleLogo = ({ color }: { color: string }) => (
	<Svg width={15} height={20} viewBox="0 0 384 512">
		<Path
			d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zM262.1 104.5c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"
			fill={color}
		/>
	</Svg>
);

type AppleAuthButtonProps = {
	disabled: boolean;
	isLoading: boolean;
	label: string;
	onPress: () => void;
};

export const AppleAuthButton = ({
	disabled,
	isLoading,
	label,
	onPress,
}: AppleAuthButtonProps) => {
	if (Platform.OS === "ios") {
		return (
			<AppleAuthentication.AppleAuthenticationButton
				buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
				buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
				cornerRadius={APPLE_BUTTON_CORNER_RADIUS}
				style={{
					height: APPLE_BUTTON_HEIGHT,
					width: "100%",
					opacity: disabled ? 0.55 : 1,
				}}
				onPress={() => {
					if (disabled || isLoading) return;
					onPress();
				}}
			/>
		);
	}

	const isDisabled = disabled || isLoading;
	return (
		<Pressable
			accessibilityLabel={label}
			accessibilityRole="button"
			disabled={isDisabled}
			onPress={onPress}
			style={({ pressed }) => ({
				alignItems: "center",
				backgroundColor: "#000000",
				borderRadius: APPLE_BUTTON_CORNER_RADIUS,
				flexDirection: "row",
				gap: 8,
				height: APPLE_BUTTON_HEIGHT,
				justifyContent: "center",
				opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1,
				paddingHorizontal: 20,
			})}
		>
			{isLoading ? (
				<ActivityIndicator color="#FFFFFF" />
			) : (
				<>
					<AppleLogo color="#FFFFFF" />
					<Text
						style={{
							color: "#FFFFFF",
							fontSize: 16,
							fontWeight: "500",
							letterSpacing: 0.1,
						}}
					>
						{label}
					</Text>
				</>
			)}
		</Pressable>
	);
};
