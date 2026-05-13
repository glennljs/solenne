import * as Linking from "expo-linking";

export const MARKETING_HOME_URL = "https://solenne.life";
export const MARKETING_TERMS_URL = `${MARKETING_HOME_URL}/terms`;
export const MARKETING_PRIVACY_URL = `${MARKETING_HOME_URL}/privacy`;

export const openExternalUrl = async (url: string) => {
	await Linking.openURL(url);
};
