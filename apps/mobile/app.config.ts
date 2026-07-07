import type { ExpoConfig } from "expo/config";

import appJson from "./app.json";

declare const process: {
	env: Record<string, string | undefined>;
};

type ExpoPlugin = NonNullable<ExpoConfig["plugins"]>[number];

const baseConfig = appJson.expo as ExpoConfig;

const readEnv = (key: string): string | undefined => {
	const value = process.env[key]?.trim();
	return value && value.length > 0 ? value : undefined;
};

const metaAppId = readEnv("EXPO_PUBLIC_META_APP_ID");
const metaClientToken = readEnv("EXPO_PUBLIC_META_CLIENT_TOKEN");

const metaPlugin =
	metaAppId && metaClientToken
		? ([
				"react-native-fbsdk-next",
				{
					appID: metaAppId,
					clientToken: metaClientToken,
					displayName: "Solenne",
					scheme: `fb${metaAppId}`,
					autoLogAppEventsEnabled: true,
					advertiserIDCollectionEnabled: false,
					isAutoInitEnabled: true,
				},
			] as ExpoPlugin)
		: null;

const plugins = [...(baseConfig.plugins ?? [])];
if (metaPlugin) {
	plugins.push(metaPlugin);
}

const config: ExpoConfig = {
	...baseConfig,
	extra: {
		...baseConfig.extra,
		metaAppEventsEnabled: Boolean(metaPlugin),
	},
	plugins,
};

export default config;
