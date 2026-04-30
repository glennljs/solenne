import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import {
	SafeAreaProvider,
	SafeAreaView
} from "react-native-safe-area-context";

import { getMobileEnv } from "@/env";

export const App = () => {
	const env = getMobileEnv();

	return (
		<SafeAreaProvider>
			<StatusBar style="dark" />
			<SafeAreaView style={styles.safeArea}>
				{env.status === "missing" ? (
					<MissingConfig missingKeys={env.missingKeys} />
				) : (
					<RootShell />
				)}
			</SafeAreaView>
		</SafeAreaProvider>
	);
};

type MissingConfigProps = {
	missingKeys: string[];
};

const MissingConfig = ({ missingKeys }: MissingConfigProps) => (
	<View accessibilityRole="alert" style={styles.centeredContent}>
		<Text style={styles.eyebrow}>Configuration required</Text>
		<Text style={styles.title}>Solenne cannot start yet.</Text>
		<Text style={styles.body}>
			Add {missingKeys.join(", ")} to the mobile environment and restart Expo.
		</Text>
	</View>
);

const RootShell = () => (
	<View style={styles.centeredContent}>
		<Text style={styles.eyebrow}>Solenne mobile</Text>
		<Text style={styles.title}>Native app foundation ready.</Text>
		<Text style={styles.body}>
			The signed-in mobile experience will be added in the next migration steps.
		</Text>
	</View>
);

const styles = StyleSheet.create({
	safeArea: {
		flex: 1,
		backgroundColor: "#f7f1e8"
	},
	centeredContent: {
		flex: 1,
		justifyContent: "center",
		paddingHorizontal: 28
	},
	eyebrow: {
		color: "#6f7f62",
		fontSize: 13,
		fontWeight: "700",
		letterSpacing: 1.2,
		marginBottom: 14,
		textTransform: "uppercase"
	},
	title: {
		color: "#33251c",
		fontSize: 34,
		fontWeight: "700",
		lineHeight: 40,
		marginBottom: 16
	},
	body: {
		color: "#67584d",
		fontSize: 17,
		lineHeight: 25,
		maxWidth: 360
	}
});
