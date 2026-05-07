import { Text, View } from "react-native";

import { typography } from "@/design/typography";

export const GalleryHeader = () => (
	<View className="gap-2 py-2">
		<Text style={typography.eyebrow}>Design system</Text>
		<Text style={typography.title}>Native UI foundation</Text>
		<Text style={typography.body}>Temporary migration gallery for core Solenne primitives.</Text>
	</View>
);
