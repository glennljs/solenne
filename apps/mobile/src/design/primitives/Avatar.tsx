import { Text, View } from "react-native";

type AvatarSize = "sm" | "md" | "lg";

type AvatarProps = {
	initials: string;
	size?: AvatarSize;
};

const containerSizeClasses: Record<AvatarSize, string> = {
	sm: "h-6 w-6",
	md: "h-8 w-8",
	lg: "h-[44px] w-[44px]",
};

const textSizeClasses: Record<AvatarSize, string> = {
	sm: "text-[11px]",
	md: "text-xs",
	lg: "text-base",
};

export const Avatar = ({ initials, size = "md" }: AvatarProps) => (
	<View
		className={`items-center justify-center rounded-full bg-sage-light ${containerSizeClasses[size]}`}
	>
		<Text className={`font-body-bold text-sage-dark ${textSizeClasses[size]}`}>
			{initials.slice(0, 2)}
		</Text>
	</View>
);
