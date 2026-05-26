export type { SolenneColorName } from "../../../../packages/ui/src/tokens";
export {
	solenneColors,
	solenneFonts,
	solenneRadii,
	solenneShadows,
	solenneSpacing,
} from "../../../../packages/ui/src/tokens";

const clampChannel = (value: number) =>
	Math.min(255, Math.max(0, Math.round(value)));

const parseHex = (hex: string): [number, number, number] => {
	const normalized = hex.replace("#", "");
	const r = Number.parseInt(normalized.slice(0, 2), 16);
	const g = Number.parseInt(normalized.slice(2, 4), 16);
	const b = Number.parseInt(normalized.slice(4, 6), 16);
	return [r, g, b];
};

const toHex = (channel: number) =>
	clampChannel(channel).toString(16).padStart(2, "0");

/**
 * Mirror of CSS `color-mix(in srgb, color amount%, base)` for the colors we use.
 * `amount` is the share of `color` (0–1); the rest is `base`.
 */
export const mixColor = (
	color: string,
	amount: number,
	base: string = "#ffffff",
) => {
	const [cr, cg, cb] = parseHex(color);
	const [br, bg, bb] = parseHex(base);
	const r = cr * amount + br * (1 - amount);
	const g = cg * amount + bg * (1 - amount);
	const b = cb * amount + bb * (1 - amount);
	return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
};

export const solenneOverlay = {
	scrim: "rgba(30, 27, 21, 0.36)",
	scrimStrong: "rgba(30, 27, 21, 0.42)",
} as const;
