import Svg, { Path } from "react-native-svg";

import { Button } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";

const AppleLogo = () => (
	<Svg width={18} height={18} viewBox="0 0 24 24">
		<Path
			d="M16.37 1.15c.06 1.03-.3 2.04-.99 2.83-.72.87-1.9 1.54-3.01 1.45-.08-.99.32-2.04.99-2.78.75-.85 2.04-1.48 3.01-1.5Zm3.36 17.07c-.6 1.36-.89 1.97-1.66 3.18-1.07 1.64-2.58 3.69-4.45 3.71-1.66.02-2.09-1.08-4.34-1.07-2.25.01-2.72 1.09-4.38 1.08-1.87-.02-3.29-1.86-4.36-3.51-2.98-4.57-3.29-9.94-1.45-12.79 1.31-2.02 3.38-3.2 5.33-3.2 1.98 0 3.23 1.09 4.87 1.09 1.59 0 2.56-1.09 4.85-1.09 1.73 0 3.56.94 4.86 2.57-4.27 2.34-3.58 8.43.73 10.03Z"
			fill={solenneColors.espresso}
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
}: AppleAuthButtonProps) => (
	<Button
		accessibilityLabel={label}
		disabled={disabled}
		isLoading={isLoading}
		leadingIcon={<AppleLogo />}
		onPress={onPress}
		size="lg"
		variant="outline"
	>
		{label}
	</Button>
);
