import solenneTokenData from "./tokens.json";

export const solenneColors = solenneTokenData.colors;

export const solenneRadii = solenneTokenData.radii;

export const solenneSpacing = solenneTokenData.spacing;

export const solenneFonts = solenneTokenData.fonts;

export const solenneShadows = solenneTokenData.shadows;

export type SolenneColorName = keyof typeof solenneColors;
