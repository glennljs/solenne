import { View } from "react-native";

import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { DesignGallery } from "@/design/DesignGallery";

export default function GalleryRoute() {
	return (
		<AuthenticatedRouteGate>
			<View className="flex-1 bg-cream">
				<DesignGallery />
			</View>
		</AuthenticatedRouteGate>
	);
}
