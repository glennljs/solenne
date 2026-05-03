import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { DesignGallery } from "@/design/DesignGallery";
import { Button } from "@/design/primitives";
import { solenneColors, solenneSpacing } from "@/design/tokens";

export default function GalleryRoute() {
	const router = useRouter();

	return (
		<View style={styles.root}>
			<View style={styles.header}>
				<Button variant="ghost" onPress={() => router.back()}>
					Back to settings
				</Button>
			</View>
			<DesignGallery />
		</View>
	);
}

const styles = StyleSheet.create({
	root: {
		backgroundColor: solenneColors.cream,
		flex: 1
	},
	header: {
		backgroundColor: solenneColors.cream,
		borderBottomColor: solenneColors.oat,
		borderBottomWidth: 1,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[2]
	}
});
