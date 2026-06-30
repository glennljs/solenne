import {
	MARKETING_PRIVACY_URL,
	MARKETING_SITE_URL,
	MARKETING_TERMS_URL,
	WEB_APP_URL,
} from "@solenne/constants";
import * as Linking from "expo-linking";

export { MARKETING_PRIVACY_URL, MARKETING_TERMS_URL, WEB_APP_URL };

export const MARKETING_HOME_URL = MARKETING_SITE_URL;

export const openExternalUrl = async (url: string) => {
	await Linking.openURL(url);
};
