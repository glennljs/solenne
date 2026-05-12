import { DMSans_400Regular } from "@expo-google-fonts/dm-sans/400Regular";
import { DMSans_500Medium } from "@expo-google-fonts/dm-sans/500Medium";
import { DMSans_700Bold } from "@expo-google-fonts/dm-sans/700Bold";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces/600SemiBold";
import { Fraunces_700Bold } from "@expo-google-fonts/fraunces/700Bold";
import { IBMPlexMono_400Regular } from "@expo-google-fonts/ibm-plex-mono/400Regular";
import { IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono/500Medium";
import { useFonts } from "expo-font";

export const fontFamilies = {
	bodyRegular: "DM Sans",
	bodyMedium: "DM Sans Medium",
	bodyBold: "DM Sans Bold",
	displaySemiBold: "Fraunces SemiBold",
	displayBold: "Fraunces",
	monoRegular: "IBM Plex Mono",
	monoMedium: "IBM Plex Mono Medium",
} as const;

export const useSolenneFonts = () => {
	const [loaded, error] = useFonts({
		[fontFamilies.displayBold]: Fraunces_700Bold,
		[fontFamilies.displaySemiBold]: Fraunces_600SemiBold,
		[fontFamilies.bodyRegular]: DMSans_400Regular,
		[fontFamilies.bodyMedium]: DMSans_500Medium,
		[fontFamilies.bodyBold]: DMSans_700Bold,
		[fontFamilies.monoRegular]: IBMPlexMono_400Regular,
		[fontFamilies.monoMedium]: IBMPlexMono_500Medium,
	});

	return {
		loaded,
		error,
	};
};
