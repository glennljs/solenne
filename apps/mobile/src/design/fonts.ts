import { DMSans_400Regular } from "@expo-google-fonts/dm-sans/400Regular";
import { DMSans_500Medium } from "@expo-google-fonts/dm-sans/500Medium";
import { DMSans_700Bold } from "@expo-google-fonts/dm-sans/700Bold";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces/600SemiBold";
import { Fraunces_700Bold } from "@expo-google-fonts/fraunces/700Bold";
import { IBMPlexMono_400Regular } from "@expo-google-fonts/ibm-plex-mono/400Regular";
import { IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono/500Medium";
import { useFonts } from "expo-font";

export const useSolenneFonts = () => {
	const [loaded, error] = useFonts({
		Fraunces: Fraunces_700Bold,
		"Fraunces SemiBold": Fraunces_600SemiBold,
		"DM Sans": DMSans_400Regular,
		"DM Sans Medium": DMSans_500Medium,
		"DM Sans Bold": DMSans_700Bold,
		"IBM Plex Mono": IBMPlexMono_400Regular,
		"IBM Plex Mono Medium": IBMPlexMono_500Medium
	});

	return {
		loaded,
		error
	};
};
