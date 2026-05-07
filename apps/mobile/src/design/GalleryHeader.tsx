import { StyleSheet, Text, View } from "react-native";

import { solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";

export const GalleryHeader = () => (
	<View style={styles.header}>
		<Text style={typography.eyebrow}>Design system</Text>
		<Text style={typography.title}>Native UI foundation</Text>
		<Text style={typography.body}>Temporary migration gallery for core Solenne primitives.</Text>
	</View>
);

const styles = StyleSheet.create({
	header: {
		gap: solenneSpacing[2],
		paddingBottom: solenneSpacing[2],
		paddingTop: solenneSpacing[2]
	}
});
