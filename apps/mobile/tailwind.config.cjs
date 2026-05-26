const {
	solenneColors,
	solenneFonts,
	solenneRadii,
	solenneSpacing,
} = require("../../packages/ui/src/tokens.cjs");

/** @type {import("tailwindcss").Config} */
module.exports = {
	content: ["./index.ts", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
	presets: [require("nativewind/preset")],
	theme: {
		extend: {
			colors: {
				cream: solenneColors.cream,
				oat: solenneColors.oat,
				"oat-light": solenneColors.oatLight,
				stone: solenneColors.stone,
				espresso: solenneColors.espresso,
				"espresso-75": solenneColors.espresso75,
				"espresso-50": solenneColors.espresso50,
				sage: solenneColors.sage,
				"sage-light": solenneColors.sageLight,
				"sage-dark": solenneColors.sageDark,
				surface: solenneColors.surface,
				"surface-hover": solenneColors.surfaceHover,
			},
			fontFamily: {
				display: [solenneFonts.display],
				"display-semibold": [`${solenneFonts.display} SemiBold`],
				body: [solenneFonts.body],
				"body-medium": [`${solenneFonts.body} Medium`],
				"body-bold": [`${solenneFonts.body} Bold`],
				mono: [solenneFonts.mono],
				"mono-medium": [`${solenneFonts.mono} Medium`],
			},
			borderRadius: {
				sm: solenneRadii.sm,
				md: solenneRadii.md,
				lg: solenneRadii.lg,
				xl: solenneRadii.xl,
			},
			spacing: {
				1: solenneSpacing[1],
				2: solenneSpacing[2],
				3: solenneSpacing[3],
				4: solenneSpacing[4],
				5: solenneSpacing[5],
				6: solenneSpacing[6],
				8: solenneSpacing[8],
				10: solenneSpacing[10],
			},
		},
	},
	plugins: [],
};
