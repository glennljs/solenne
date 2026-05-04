import { StyleSheet, View } from "react-native";

import { DesignGallery } from "@/design/DesignGallery";
import { solenneColors } from "@/design/tokens";

export default function GalleryRoute() {
	return (
		<View style={styles.root}>
			<DesignGallery />
		</View>
	);
}

const styles = StyleSheet.create({
	root: {
		backgroundColor: solenneColors.cream,
		flex: 1
	}
});
