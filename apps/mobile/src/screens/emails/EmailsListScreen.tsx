import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";

import { messageViews } from "./data";
import { EmailCard } from "./EmailCard";

export const EmailsListScreen = () => {
	const router = useRouter();

	return (
		<View style={styles.screen}>
			<Text style={listStyles.pageTitle}>Emails</Text>

			<View style={listStyles.sectionHeader}>
				<Feather name="mail" size={18} color={solenneColors.espresso} />
				<Text style={listStyles.sectionTitle}>Ingested emails</Text>
			</View>

			<View style={listStyles.list}>
				{messageViews.map((message) => (
					<EmailCard
						key={message._id}
						message={message}
						onPress={() => router.push(`/emails/${encodeURIComponent(message._id)}`)}
					/>
				))}
			</View>
		</View>
	);
};

const styles = StyleSheet.create({
	screen: {
		gap: solenneSpacing[4]
	}
});

const listStyles = StyleSheet.create({
	pageTitle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 30,
		letterSpacing: -0.5,
		lineHeight: 36
	},
	sectionHeader: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingTop: solenneSpacing[1]
	},
	sectionTitle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 20,
		letterSpacing: -0.2,
		lineHeight: 26
	},
	list: {
		gap: solenneSpacing[3]
	}
});
