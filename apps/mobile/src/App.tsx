import "@/global.css";

import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import {
	SafeAreaProvider,
	SafeAreaView
} from "react-native-safe-area-context";

import { DesignGallery } from "@/design/DesignGallery";
import { useSolenneFonts } from "@/design/fonts";
import { solenneColors, solenneFonts } from "@/design/tokens";
import { getMobileEnv } from "@/env";

export const App = () => {
	const env = getMobileEnv();
	const fonts = useSolenneFonts();

	return (
		<SafeAreaProvider>
			<StatusBar style="dark" />
			<SafeAreaView style={styles.safeArea}>
				{env.status === "missing" ? (
					<MissingConfig missingKeys={env.missingKeys} />
				) : !fonts.loaded && !fonts.error ? (
					<LoadingFonts />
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

const LoadingFonts = () => (
	<View style={styles.centeredContent}>
		<Text style={styles.eyebrow}>Solenne mobile</Text>
		<Text style={styles.title}>Loading Solenne typography.</Text>
		<Text style={styles.body}>
			Preparing Fraunces, DM Sans, and IBM Plex Mono.
		</Text>
	</View>
);

const RootShell = () => <DesignGallery />;

const styles = StyleSheet.create({
	safeArea: {
		flex: 1,
		backgroundColor: solenneColors.cream
	},
	centeredContent: {
		flex: 1,
		justifyContent: "center",
		paddingHorizontal: 28
	},
	eyebrow: {
		color: solenneColors.sageDark,
		fontFamily: solenneFonts.mono,
		fontSize: 13,
		fontWeight: "700",
		letterSpacing: 0,
		marginBottom: 14,
		textTransform: "uppercase"
	},
	title: {
		color: solenneColors.espresso,
		fontFamily: solenneFonts.display,
		fontSize: 34,
		fontWeight: "700",
		lineHeight: 40,
		marginBottom: 16
	},
	body: {
		color: solenneColors.espresso75,
		fontFamily: solenneFonts.body,
		fontSize: 17,
		lineHeight: 25,
		maxWidth: 360
	}
});
