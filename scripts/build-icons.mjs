#!/usr/bin/env node
// Renders all raster brand assets from the sunburst mark.
// Source of truth for geometry lives in apps/marketing/public/brand-mark.svg
// and apps/marketing/src/pages/IconsPage.tsx (variant `sunburst`).

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const COLORS = {
	plate: "#F1E7DA",        // hsl(35 45% 90%) — warm cream
	stroke: "#3F5A42",       // hsl(128 18% 30%) — sage-dark
	sunInner: "#E6CCA8",     // hsl(35 55% 78%) — warm gold
};

const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);

// Build a sunburst SVG string at the given pixel size with knobs for context.
//   plate:      "rounded" | "square" | "none"
//   contentScale: multiplier on the inner 128-unit composition (1 = full-bleed)
function sunburstSVG({ size, plate = "rounded", contentScale = 1 }) {
	const plateMarkup = (() => {
		if (plate === "none") return "";
		const rx = plate === "rounded" ? Math.round(size * (28 / 128)) : 0;
		return `<rect width="${size}" height="${size}" rx="${rx}" fill="${COLORS.plate}"/>`;
	})();

	// Place a 128×128 viewBox content centered, scaled.
	const fitted = size * contentScale;
	const offset = (size - fitted) / 2;
	const rays = RAY_ANGLES.map(
		(deg) =>
			`<line x1="0" y1="-50" x2="0" y2="-32" stroke-width="3.5" stroke-linecap="round" transform="rotate(${deg})"/>`,
	).join("");

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none">
${plateMarkup}
<g transform="translate(${offset} ${offset}) scale(${fitted / 128})">
  <g transform="translate(64 64)" stroke="${COLORS.stroke}">
    ${rays}
    <circle r="20" fill="${COLORS.stroke}" stroke="none"/>
    <circle r="14" fill="${COLORS.sunInner}" stroke="none"/>
  </g>
</g>
</svg>`;
}

async function renderPng(svg, outPath, { background } = {}) {
	await mkdir(dirname(outPath), { recursive: true });
	let pipeline = sharp(Buffer.from(svg), { density: 384 });
	if (background) pipeline = pipeline.flatten({ background });
	await pipeline.png().toFile(outPath);
	console.log(`  → ${outPath.replace(ROOT + "/", "")}`);
}

async function renderSvgFile(svg, outPath, size) {
	await mkdir(dirname(outPath), { recursive: true });
	const buf = await sharp(Buffer.from(svg), { density: 384 })
		.resize(size, size)
		.png()
		.toBuffer();
	await writeFile(outPath, buf);
	console.log(`  → ${outPath.replace(ROOT + "/", "")}`);
}

async function main() {
	console.log("Rendering sunburst raster assets…");

	// Apple touch icon — 180×180 with rounded plate (iOS re-masks but rounded looks fine in older contexts)
	const appleTouch = sunburstSVG({ size: 180, plate: "rounded" });
	await renderSvgFile(appleTouch, resolve(ROOT, "apps/marketing/public/apple-touch-icon.png"), 180);
	await renderSvgFile(appleTouch, resolve(ROOT, "apps/web/public/apple-touch-icon.png"), 180);

	// iOS / Expo icon.png — 1024×1024 full-bleed square (iOS applies its own corner mask).
	const iosIcon = sunburstSVG({ size: 1024, plate: "square" });
	await renderSvgFile(iosIcon, resolve(ROOT, "apps/mobile/assets/icon.png"), 1024);
	await renderSvgFile(
		iosIcon,
		resolve(ROOT, "apps/mobile/ios/Solenne/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png"),
		1024,
	);

	// Splash icon — transparent bg, content centered at 50% so the splash color shows around it.
	const splash = sunburstSVG({ size: 1024, plate: "none", contentScale: 0.5 });
	await renderSvgFile(splash, resolve(ROOT, "apps/mobile/assets/splash-icon.png"), 1024);

	// Android adaptive foreground — transparent bg, content scaled to ~60% to stay inside the 66% safe zone.
	const adaptive = sunburstSVG({ size: 1024, plate: "none", contentScale: 0.6 });
	await renderSvgFile(adaptive, resolve(ROOT, "apps/mobile/assets/adaptive-icon.png"), 1024);

	// OG image — rasterize the existing SVG (it already contains the swapped sunburst lockup).
	const ogSvgPath = resolve(ROOT, "apps/marketing/public/og-image.svg");
	const ogSvg = await readFile(ogSvgPath, "utf8");
	const ogOutPath = resolve(ROOT, "apps/marketing/public/og-image.png");
	await mkdir(dirname(ogOutPath), { recursive: true });
	await sharp(Buffer.from(ogSvg), { density: 192 })
		.resize(1200, 630)
		.png()
		.toFile(ogOutPath);
	console.log(`  → ${ogOutPath.replace(ROOT + "/", "")}`);

	console.log("Done.");
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
