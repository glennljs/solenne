import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

type FullScreenStatusProps = {
	body: string;
	title: string;
};

export const FullScreenStatus = ({ body, title }: FullScreenStatusProps) => (
	<SafeAreaView style={styles.safeArea}>
		<View style={styles.content}>
			<Text style={styles.eyebrow}>Solenne mobile</Text>
			<Text style={styles.title}>{title}</Text>
			<Text style={styles.body}>{body}</Text>
		</View>
	</SafeAreaView>
);

const styles = StyleSheet.create({
	safeArea: {
		backgroundColor: solenneColors.cream,
		flex: 1
	},
	content: {
		flex: 1,
		justifyContent: "center",
		paddingHorizontal: 28
	},
	eyebrow: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 12,
		letterSpacing: 1.6,
		marginBottom: 14,
		textTransform: "uppercase"
	},
	title: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 32,
		lineHeight: 38,
		marginBottom: 16
	},
	body: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 16,
		lineHeight: 24,
		maxWidth: 360
	}
});
