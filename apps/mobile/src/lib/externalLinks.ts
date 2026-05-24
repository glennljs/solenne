import * as Linking from "expo-linking";

export const MARKETING_HOME_URL = "https://solenne.life";
export const MARKETING_TERMS_URL = `${MARKETING_HOME_URL}/terms`;
export const MARKETING_PRIVACY_URL = `${MARKETING_HOME_URL}/privacy`;

// The Solenne web app — where desktop-only flows (e.g. Gmail auto-forwarding
// filters, which need Gmail settings unavailable on mobile) are completed.
export const WEB_APP_URL = "https://app.solenne.life";

export const openExternalUrl = async (url: string) => {
	await Linking.openURL(url);
};
