import { Feather } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

type FirstCandidateBannerProps = {
	firstName: string;
};

export const FirstCandidateBanner = ({ firstName }: FirstCandidateBannerProps) => (
	<View style={styles.banner}>
		<Feather name="mail" size={16} color={solenneColors.sageDark} />
		<View style={styles.copy}>
			<Text style={styles.title}>First review is ready</Text>
			<Text style={styles.body}>
				Approve the school form to keep {firstName}'s week current.
			</Text>
		</View>
	</View>
);

const styles = StyleSheet.create({
	banner: {
		alignItems: "flex-start",
		backgroundColor: mixColor(solenneColors.sage, 0.1),
		borderColor: mixColor(solenneColors.sage, 0.22),
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	copy: {
		flex: 1,
		gap: 2
	},
	title: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 14,
		lineHeight: 20
	},
	body: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	}
});
