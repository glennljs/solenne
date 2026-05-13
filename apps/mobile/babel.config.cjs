module.exports = function babelConfig(api) {
	api.cache(true);

	return {
		presets: ["babel-preset-expo", "nativewind/babel"],
		plugins: [
			[
				"module-resolver",
				{
					alias: {
						"@": "./src",
					},
					extensions: [".ios.ts", ".android.ts", ".ts", ".tsx", ".js", ".jsx"],
				},
			],
			"react-native-worklets/plugin",
		],
	};
};
