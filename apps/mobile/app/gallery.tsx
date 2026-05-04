import { StyleSheet, View } from "react-native";

import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { DesignGallery } from "@/design/DesignGallery";
import { solenneColors } from "@/design/tokens";

export default function GalleryRoute() {
	return (
		<AuthenticatedRouteGate>
			<View style={styles.root}>
				<DesignGallery />
			</View>
		</AuthenticatedRouteGate>
	);
}

const styles = StyleSheet.create({
	root: {
		backgroundColor: solenneColors.cream,
		flex: 1
	}
});
