import type { ReactNode, SVGProps } from "react";

/**
 * Dev-only page for exploring icon / favicon variants.
 * Not pre-rendered, not linked from anywhere. Visit /icons in dev.
 *
 * All variants are generated in SVG so we can iterate in code (vs. image gen,
 * which still struggles with precise geometric marks). Each variant is shown
 * at a few sizes — including 16/32 px favicon legibility — and inside an
 * iOS-style squircle for app-icon preview.
 */

/* ============================================================
   Tokens (mirrors styles.css)
   ============================================================ */
const TOKENS = {
	cream: "hsl(39 30% 97%)",
	oat: "hsl(36 20% 87%)",
	oatLight: "hsl(38 18% 92%)",
	stone: "hsl(33 12% 72%)",
	espresso: "hsl(40 16% 10%)",
	espresso75: "hsl(40 16% 25%)",
	espresso50: "hsl(40 12% 45%)",
	sage: "hsl(128 15% 42%)",
	sageLight: "hsl(128 14% 88%)",
	sageDark: "hsl(128 18% 30%)",
	sand: "#9A8973",
	sandLight: "#B8A88E",
	sandDark: "#7A6A55",
	// Original mark colors
	currentSand: "#9A8973",
	currentSage: "#99A083",
	currentSageDark: "#6F7660",
};

/* ============================================================
   Shared mask paths — the "Y" / two-streams-converge cutout
   ============================================================ */
function CutoutMask({ id, strokeWidth = 8 }: { id: string; strokeWidth?: number }) {
	return (
		<mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128">
			<rect width="128" height="128" fill="#fff" />
			<path
				d="M64 112V69"
				stroke="#000"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth={strokeWidth}
			/>
			<path
				d="M64 112c0-15.7-6.7-27.5-20.2-35.4C30.4 68.7 24 58 24.6 44.5"
				stroke="#000"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth={strokeWidth}
			/>
			<path
				d="M64 112c0-15.7 6.7-27.5 20.2-35.4 13.4-7.9 19.8-18.6 19.2-32.1"
				stroke="#000"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth={strokeWidth}
			/>
		</mask>
	);
}

const SHIELD_TOP = "M64 12c2.7 0 5.3 1 7.2 3l29.7 28.7C86.7 46.5 74.5 57.3 64 76 53.5 57.3 41.3 46.5 27.1 43.7L56.8 15c1.9-2 4.5-3 7.2-3Z";
const SHIELD_LEFT = "M27.5 47.5C21.2 55.2 18 64.5 18 75.3v25.2c0 10.8 8.7 19.5 19.5 19.5h6.8c1.9-11.7 8.6-21.7 20.1-29.9V79.7C48 69.3 35.7 58.6 27.5 47.5Z";
const SHIELD_RIGHT = "M100.5 47.5C92.3 58.6 80 69.3 63.6 79.7v10.4c11.5 8.2 18.2 18.2 20.1 29.9h6.8c10.8 0 19.5-8.7 19.5-19.5V75.3c0-10.8-3.2-20.1-9.5-27.8Z";

/* ============================================================
   Variant components — each is a self-contained SVG icon
   ============================================================ */

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function svgProps(size: number, rest: SVGProps<SVGSVGElement>) {
	return {
		width: size,
		height: size,
		viewBox: "0 0 128 128",
		xmlns: "http://www.w3.org/2000/svg",
		fill: "none" as const,
		...rest,
	};
}

/* V0 — Current mark (baseline) */
function IconCurrent({ size = 128, ...rest }: IconProps) {
	const id = "cur" + size;
	return (
		<svg {...svgProps(size, rest)}>
			<CutoutMask id={id} />
			<g mask={`url(#${id})`}>
				<path d={SHIELD_TOP} fill={TOKENS.currentSand} />
				<path d={SHIELD_LEFT} fill={TOKENS.currentSage} />
				<path d={SHIELD_RIGHT} fill={TOKENS.currentSageDark} />
			</g>
		</svg>
	);
}

/* V1 — Mono sage */
function IconMonoSage({ size = 128, ...rest }: IconProps) {
	const id = "ms" + size;
	return (
		<svg {...svgProps(size, rest)}>
			<CutoutMask id={id} />
			<g mask={`url(#${id})`}>
				<path d={SHIELD_TOP} fill={TOKENS.sage} />
				<path d={SHIELD_LEFT} fill={TOKENS.sage} />
				<path d={SHIELD_RIGHT} fill={TOKENS.sage} />
			</g>
		</svg>
	);
}

/* V2 — Mono espresso (high contrast for tiny favicon) */
function IconMonoEspresso({ size = 128, ...rest }: IconProps) {
	const id = "me" + size;
	return (
		<svg {...svgProps(size, rest)}>
			<CutoutMask id={id} strokeWidth={size <= 24 ? 12 : 8} />
			<g mask={`url(#${id})`}>
				<path d={SHIELD_TOP} fill={TOKENS.espresso} />
				<path d={SHIELD_LEFT} fill={TOKENS.espresso} />
				<path d={SHIELD_RIGHT} fill={TOKENS.espresso} />
			</g>
		</svg>
	);
}

/* V3 — Tonal sage (light → dark gradient by panel) */
function IconTonalSage({ size = 128, ...rest }: IconProps) {
	const id = "ts" + size;
	return (
		<svg {...svgProps(size, rest)}>
			<CutoutMask id={id} />
			<g mask={`url(#${id})`}>
				<path d={SHIELD_TOP} fill="hsl(128 14% 62%)" />
				<path d={SHIELD_LEFT} fill={TOKENS.sage} />
				<path d={SHIELD_RIGHT} fill={TOKENS.sageDark} />
			</g>
		</svg>
	);
}

/* V4 — Inverted: cream mark, espresso plate (looks great on dark) */
function IconInverted({ size = 128, ...rest }: IconProps) {
	const id = "inv" + size;
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.espresso} />
			<CutoutMask id={id} />
			<g mask={`url(#${id})`} transform="translate(0,0)">
				<path d={SHIELD_TOP} fill={TOKENS.cream} opacity={0.95} />
				<path d={SHIELD_LEFT} fill="hsl(128 18% 70%)" />
				<path d={SHIELD_RIGHT} fill="hsl(128 18% 55%)" />
			</g>
		</svg>
	);
}

/* V5 — Stamp: subtle, branded; mark inside an oat circle on cream */
function IconStamp({ size = 128, ...rest }: IconProps) {
	const id = "st" + size;
	return (
		<svg {...svgProps(size, rest)}>
			<circle cx="64" cy="64" r="62" fill={TOKENS.cream} stroke={TOKENS.oat} strokeWidth="3" />
			<g transform="translate(16,16) scale(0.75)">
				<CutoutMask id={id} />
				<g mask={`url(#${id})`}>
					<path d={SHIELD_TOP} fill={TOKENS.currentSand} />
					<path d={SHIELD_LEFT} fill={TOKENS.currentSage} />
					<path d={SHIELD_RIGHT} fill={TOKENS.currentSageDark} />
				</g>
			</g>
		</svg>
	);
}

/* V6 — Outline / monoline (paper-cut feel) */
function IconOutline({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<g
				stroke={TOKENS.espresso}
				strokeWidth="5"
				strokeLinejoin="round"
				strokeLinecap="round"
				fill="none"
			>
				<path d="M64 12c2.7 0 5.3 1 7.2 3l32 31c4 4 6 9.5 6 15v36c0 13.3-10.7 24-24 24H42c-13.3 0-24-10.7-24-24V61c0-5.5 2-11 6-15l32-31c1.9-2 4.5-3 8-3Z" />
				<path d="M64 112V69" />
				<path d="M64 112c0-15.7-6.7-27.5-20.2-35.4C30.4 68.7 24 58 24.6 44.5" />
				<path d="M64 112c0-15.7 6.7-27.5 20.2-35.4 13.4-7.9 19.8-18.6 19.2-32.1" />
			</g>
		</svg>
	);
}

/* V7 — Filled "Y" mark on cream shield (positive-space inversion) */
function IconPositiveY({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<path
				d="M64 12c2.7 0 5.3 1 7.2 3l32 31c4 4 6 9.5 6 15v36c0 13.3-10.7 24-24 24H42c-13.3 0-24-10.7-24-24V61c0-5.5 2-11 6-15l32-31c1.9-2 4.5-3 8-3Z"
				fill={TOKENS.sageLight}
			/>
			<g
				stroke={TOKENS.sageDark}
				strokeWidth="9"
				strokeLinejoin="round"
				strokeLinecap="round"
				fill="none"
			>
				<path d="M64 108V67" />
				<path d="M64 108c0-15-6.5-26-19-33.5C32 67 26 56.5 26.5 43" />
				<path d="M64 108c0-15 6.5-26 19-33.5 13-7.5 19-18 18.5-31.5" />
			</g>
		</svg>
	);
}

/* V8 — Squircle plate with mark (Apple-style app icon) */
function IconSquircle({ size = 128, ...rest }: IconProps) {
	const id = "sq" + size;
	return (
		<svg {...svgProps(size, rest)}>
			<defs>
				<linearGradient id={`sqg${size}`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="hsl(39 32% 98%)" />
					<stop offset="1" stopColor="hsl(36 22% 90%)" />
				</linearGradient>
			</defs>
			<rect width="128" height="128" rx="28" fill={`url(#sqg${size})`} />
			<g transform="translate(12,12) scale(0.812)">
				<CutoutMask id={id} />
				<g mask={`url(#${id})`}>
					<path d={SHIELD_TOP} fill={TOKENS.currentSand} />
					<path d={SHIELD_LEFT} fill={TOKENS.currentSage} />
					<path d={SHIELD_RIGHT} fill={TOKENS.currentSageDark} />
				</g>
			</g>
		</svg>
	);
}

/* V9 — Squircle plate, sage gradient (more saturated app icon) */
function IconSquircleSage({ size = 128, ...rest }: IconProps) {
	const id = "sqs" + size;
	return (
		<svg {...svgProps(size, rest)}>
			<defs>
				<linearGradient id={`sqsg${size}`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="hsl(128 18% 55%)" />
					<stop offset="1" stopColor="hsl(128 22% 32%)" />
				</linearGradient>
			</defs>
			<rect width="128" height="128" rx="28" fill={`url(#sqsg${size})`} />
			<g transform="translate(12,12) scale(0.812)">
				<CutoutMask id={id} />
				<g mask={`url(#${id})`}>
					<path d={SHIELD_TOP} fill={TOKENS.cream} />
					<path d={SHIELD_LEFT} fill="hsl(39 30% 92%)" />
					<path d={SHIELD_RIGHT} fill="hsl(39 28% 85%)" />
				</g>
			</g>
		</svg>
	);
}

/* V10 — Dawn / Solenne sunrise (warm gradient, no cutout — minimal silhouette) */
function IconDawn({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<defs>
				<linearGradient id={`dawn${size}`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="hsl(35 50% 78%)" />
					<stop offset="0.55" stopColor="hsl(38 28% 88%)" />
					<stop offset="1" stopColor="hsl(128 14% 80%)" />
				</linearGradient>
			</defs>
			<rect width="128" height="128" rx="28" fill={`url(#dawn${size})`} />
			{/* sun */}
			<circle cx="64" cy="58" r="20" fill="hsl(35 60% 70%)" opacity="0.85" />
			{/* shield silhouette */}
			<g opacity="0.92">
				<path
					d="M64 32c1.7 0 3.4 0.6 4.6 1.8l22 21c2.5 2.5 3.8 6 3.8 9.5v24c0 8.4-6.8 15.2-15.2 15.2H48.8C40.4 103.5 33.6 96.7 33.6 88.3V64.3c0-3.5 1.3-7 3.8-9.5l22-21C60.6 32.6 62.3 32 64 32Z"
					fill={TOKENS.sageDark}
				/>
			</g>
			{/* Y stroke */}
			<g stroke={TOKENS.cream} strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.9">
				<path d="M64 98V78" />
				<path d="M64 98c0-7-3-12.3-9-15.7-6-3.5-8.8-8.3-8.6-14.3" />
				<path d="M64 98c0-7 3-12.3 9-15.7 6-3.5 8.8-8.3 8.6-14.3" />
			</g>
		</svg>
	);
}

/* === Transparent sunburst variants (no plate) === */

/* Bare: same two-tone sunburst (sage-dark + warm-gold center), no plate */
function IconSunburstBare({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<svg {...svgProps(size, rest)}>
			<g transform="translate(64 64)" stroke={TOKENS.sageDark}>
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="20" fill={TOKENS.sageDark} />
				<circle r="14" fill="hsl(35 55% 78%)" />
			</g>
		</svg>
	);
}

/* Bare mono: drop the gold center; sage-dark only. Cleaner at tiny sizes */
function IconSunburstBareMono({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<svg {...svgProps(size, rest)}>
			<g transform="translate(64 64)" stroke={TOKENS.sageDark}>
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="18" fill={TOKENS.sageDark} />
			</g>
		</svg>
	);
}

/* Bare currentColor: inherits text color from CSS — for inline UI buttons / sidebar */
function IconSunburstBareCurrent({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<svg {...svgProps(size, rest)}>
			<g transform="translate(64 64)" stroke="currentColor">
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="20" fill="currentColor" />
				<circle r="11" fill="currentColor" fillOpacity={0.18} />
			</g>
		</svg>
	);
}

/* Bare ring: rays + outline-only sun (no fill in center, just stroke) — lightest weight */
function IconSunburstBareRing({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<svg {...svgProps(size, rest)}>
			<g transform="translate(64 64)" stroke={TOKENS.sageDark} fill="none">
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="18" strokeWidth="4" />
			</g>
		</svg>
	);
}

/* V11 — Letterform "S" monogram, same palette */
function IconMonogramS({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			<path
				d="M88 44c-4-9-13-15-24-15-13 0-22 8-22 19 0 9 6 14 18 17l10 2.5c12 3 18 8 18 18 0 12-10 20-24 20-13 0-23-6-27-16"
				stroke={TOKENS.sageDark}
				strokeWidth="11"
				strokeLinecap="round"
				fill="none"
			/>
			<circle cx="40" cy="29" r="5" fill={TOKENS.currentSand} />
			<circle cx="88" cy="99" r="5" fill={TOKENS.currentSage} />
		</svg>
	);
}

/* V12 — Calendar-cell gridded mark (concept: emails → calendar) */
function IconCalGrid({ size = 128, ...rest }: IconProps) {
	const id = "cg" + size;
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			{/* faint calendar grid */}
			<g stroke={TOKENS.oat} strokeWidth="1.5" opacity="0.9">
				{[0, 1, 2, 3, 4].map((i) => (
					<line key={`v${i}`} x1={20 + i * 22} y1="20" x2={20 + i * 22} y2="108" />
				))}
				{[0, 1, 2, 3, 4].map((i) => (
					<line key={`h${i}`} x1="20" y1={20 + i * 22} x2="108" y2={20 + i * 22} />
				))}
			</g>
			{/* mark on top, slightly smaller */}
			<g transform="translate(16,16) scale(0.75)">
				<CutoutMask id={id} />
				<g mask={`url(#${id})`}>
					<path d={SHIELD_TOP} fill={TOKENS.currentSand} />
					<path d={SHIELD_LEFT} fill={TOKENS.currentSage} />
					<path d={SHIELD_RIGHT} fill={TOKENS.currentSageDark} />
				</g>
			</g>
		</svg>
	);
}

/* V13 — Bold favicon-optimized variant (chunky strokes, no fine detail) */
function IconFaviconBold({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.sageDark} />
			<g stroke={TOKENS.cream} strokeWidth="14" strokeLinecap="round" fill="none">
				<path d="M64 104V64" />
				<path d="M64 104c0-16-7-28-20-36" />
				<path d="M64 104c0-16 7-28 20-36" />
			</g>
		</svg>
	);
}

/* V14 — Envelope+Y (literal product metaphor) */
function IconEnvelope({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			<rect
				x="20"
				y="34"
				width="88"
				height="60"
				rx="6"
				fill={TOKENS.oatLight}
				stroke={TOKENS.oat}
				strokeWidth="2"
			/>
			<path
				d="M20 40 L64 70 L108 40"
				stroke={TOKENS.stone}
				strokeWidth="2.5"
				fill="none"
				strokeLinejoin="round"
			/>
			<g stroke={TOKENS.sageDark} strokeWidth="8" strokeLinecap="round" fill="none">
				<path d="M64 94V76" />
				<path d="M64 94c0-7-3.5-12-10-16" />
				<path d="M64 94c0-7 3.5-12 10-16" />
			</g>
		</svg>
	);
}

/* ============================================================
   Abstract variants — new concepts, no shield/Y silhouette
   ============================================================ */

/* V15 — Orbit: many satellites converging on one center */
function IconOrbit({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			<g fill="none" stroke={TOKENS.sage} strokeWidth="2" opacity="0.55">
				<ellipse cx="64" cy="64" rx="46" ry="18" />
				<ellipse cx="64" cy="64" rx="46" ry="18" transform="rotate(60 64 64)" />
				<ellipse cx="64" cy="64" rx="46" ry="18" transform="rotate(-60 64 64)" />
			</g>
			{/* satellites on each orbit */}
			<circle cx="110" cy="64" r="4.5" fill={TOKENS.currentSand} />
			<circle cx="41" cy="25" r="4.5" fill={TOKENS.sageDark} />
			<circle cx="41" cy="103" r="4.5" fill={TOKENS.sageDark} />
			{/* sun / convergence */}
			<circle cx="64" cy="64" r="11" fill={TOKENS.sageDark} />
			<circle cx="64" cy="64" r="5" fill={TOKENS.cream} />
		</svg>
	);
}

/* V16 — Knot: three interlaced loops (family ties, woven) */
function IconKnot({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			<g
				fill="none"
				strokeWidth="9"
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				<circle cx="64" cy="46" r="22" stroke={TOKENS.sageDark} />
				<circle cx="48" cy="74" r="22" stroke={TOKENS.currentSand} />
				<circle cx="80" cy="74" r="22" stroke={TOKENS.sage} />
			</g>
		</svg>
	);
}

/* V17 — Constellation: quiet dot network */
function IconConstellation({ size = 128, ...rest }: IconProps) {
	const pts: [number, number][] = [
		[30, 30],
		[98, 36],
		[42, 64],
		[88, 70],
		[64, 96],
	];
	const edges: [number, number][] = [
		[0, 2],
		[1, 3],
		[2, 4],
		[3, 4],
		[2, 3],
	];
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			<g stroke={TOKENS.stone} strokeWidth="1.5">
				{edges.map(([a, b], i) => (
					<line
						key={i}
						x1={pts[a][0]}
						y1={pts[a][1]}
						x2={pts[b][0]}
						y2={pts[b][1]}
					/>
				))}
			</g>
			{pts.map(([x, y], i) => (
				<circle
					key={i}
					cx={x}
					cy={y}
					r={i === 4 ? 7 : 4.5}
					fill={i === 4 ? TOKENS.sageDark : TOKENS.currentSand}
				/>
			))}
		</svg>
	);
}

/* V18 — Vesica: two overlapping circles, intersection deepens */
function IconVesica({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			<defs>
				<clipPath id={`vc-l${size}`}>
					<circle cx="48" cy="64" r="34" />
				</clipPath>
				<clipPath id={`vc-r${size}`}>
					<circle cx="80" cy="64" r="34" />
				</clipPath>
			</defs>
			<circle
				cx="48"
				cy="64"
				r="34"
				fill={TOKENS.currentSand}
				opacity="0.7"
			/>
			<circle cx="80" cy="64" r="34" fill={TOKENS.sage} opacity="0.7" />
			<g clipPath={`url(#vc-l${size})`}>
				<circle cx="80" cy="64" r="34" fill={TOKENS.sageDark} />
			</g>
		</svg>
	);
}

/* V19 — Aperture: iris blades around a sage core */
function IconAperture({ size = 128, ...rest }: IconProps) {
	const blades = [0, 60, 120, 180, 240, 300];
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			<g transform="translate(64 64)">
				{blades.map((deg, i) => (
					<path
						key={i}
						d="M0 -40 L 22 -8 L 0 6 Z"
						fill={i % 2 === 0 ? TOKENS.sage : TOKENS.sageDark}
						transform={`rotate(${deg})`}
						opacity="0.92"
					/>
				))}
				<circle r="9" fill={TOKENS.cream} />
				<circle r="4" fill={TOKENS.currentSand} />
			</g>
		</svg>
	);
}

/* V20 — Bloom: five petals around a center (household members) */
function IconBloom({ size = 128, ...rest }: IconProps) {
	const petals = [0, 72, 144, 216, 288];
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			<g transform="translate(64 64)">
				{petals.map((deg) => (
					<ellipse
						key={deg}
						cx="0"
						cy="-26"
						rx="11"
						ry="22"
						fill={TOKENS.sage}
						opacity="0.78"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="9" fill={TOKENS.currentSand} />
			</g>
		</svg>
	);
}

/* V21 — Prism: line enters, fan of warm rays exits (single → many, or the inverse read) */
function IconPrism({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			{/* incoming beam */}
			<line
				x1="10"
				y1="64"
				x2="50"
				y2="64"
				stroke={TOKENS.espresso}
				strokeWidth="3.5"
				strokeLinecap="round"
			/>
			{/* prism */}
			<path
				d="M52 36 L88 64 L52 92 Z"
				fill={TOKENS.sageLight}
				stroke={TOKENS.sageDark}
				strokeWidth="2.5"
				strokeLinejoin="round"
			/>
			{/* refracted rays */}
			<g strokeWidth="3" strokeLinecap="round">
				<line x1="88" y1="64" x2="118" y2="46" stroke="hsl(35 60% 65%)" />
				<line x1="88" y1="64" x2="120" y2="58" stroke="hsl(38 40% 60%)" />
				<line x1="88" y1="64" x2="120" y2="70" stroke={TOKENS.sage} />
				<line x1="88" y1="64" x2="118" y2="82" stroke={TOKENS.sageDark} />
			</g>
		</svg>
	);
}

/* V22 — Waveform: nested arcs converging in amplitude (signal → calm) */
function IconWaveform({ size = 128, ...rest }: IconProps) {
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.cream} />
			<g
				fill="none"
				strokeLinecap="round"
				stroke={TOKENS.sageDark}
				transform="translate(0 4)"
			>
				<path
					d="M16 40 Q40 8 64 40 T112 40"
					strokeWidth="3"
					opacity="0.45"
				/>
				<path
					d="M16 64 Q40 40 64 64 T112 64"
					strokeWidth="3.5"
					opacity="0.7"
				/>
				<path
					d="M16 88 Q40 76 64 88 T112 88"
					strokeWidth="4"
				/>
			</g>
			<circle cx="112" cy="92" r="5" fill={TOKENS.currentSand} />
		</svg>
	);
}

/* V23 — Solenne sunburst: rays radiating from a sun (name → soleil) */
function IconSunburst({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill="hsl(35 45% 90%)" />
			<g transform="translate(64 64)" stroke={TOKENS.sageDark}>
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="20" fill={TOKENS.sageDark} />
				<circle r="14" fill="hsl(35 55% 78%)" />
			</g>
		</svg>
	);
}

/* V24 — Sunrise: half sun cresting a horizon line */
function IconSunrise({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 7 }, (_, i) => (i - 3) * 22);
	const cid = `sr${size}`;
	return (
		<svg {...svgProps(size, rest)}>
			<defs>
				<clipPath id={cid}>
					<rect x="0" y="0" width="128" height="86" />
				</clipPath>
				<linearGradient id={`srbg${size}`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="hsl(35 55% 86%)" />
					<stop offset="0.6" stopColor="hsl(38 30% 92%)" />
					<stop offset="1" stopColor="hsl(128 14% 84%)" />
				</linearGradient>
			</defs>
			<rect width="128" height="128" rx="28" fill={`url(#srbg${size})`} />
			<g transform="translate(64 86)" stroke={TOKENS.sageDark}>
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
			</g>
			<g clipPath={`url(#${cid})`}>
				<circle cx="64" cy="86" r="20" fill={TOKENS.sageDark} />
				<circle cx="64" cy="86" r="13" fill="hsl(35 60% 72%)" />
			</g>
			<line
				x1="12"
				y1="86"
				x2="116"
				y2="86"
				stroke={TOKENS.sageDark}
				strokeWidth="2.5"
				strokeLinecap="round"
				opacity="0.55"
			/>
		</svg>
	);
}

/* V25 — Tapered: triangular rays */
function IconSunburstTapered({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill="hsl(35 45% 90%)" />
			<g transform="translate(64 64)">
				{rays.map((deg) => (
					<path
						key={deg}
						d="M-4 -30 L 0 -52 L 4 -30 Z"
						fill={TOKENS.sageDark}
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="22" fill={TOKENS.sageDark} />
				<circle r="14" fill="hsl(35 55% 78%)" />
			</g>
		</svg>
	);
}

/* V26 — Alternating: 16 rays in two lengths */
function IconSunburstAlt({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 16 }, (_, i) => i * (360 / 16));
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill="hsl(35 45% 90%)" />
			<g transform="translate(64 64)" stroke={TOKENS.sageDark} strokeLinecap="round">
				{rays.map((deg, i) => (
					<line
						key={deg}
						x1="0"
						y1={i % 2 === 0 ? -50 : -42}
						x2="0"
						y2={i % 2 === 0 ? -32 : -34}
						strokeWidth={i % 2 === 0 ? 3.5 : 2}
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="20" fill={TOKENS.sageDark} />
				<circle r="13" fill="hsl(35 55% 78%)" />
			</g>
		</svg>
	);
}

/* V27 — Y-core: Y mark inside the sun (ties sun to the brand silhouette) */
function IconSunburstY({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill="hsl(35 45% 90%)" />
			<g transform="translate(64 64)" stroke={TOKENS.sageDark}>
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
			</g>
			<circle cx="64" cy="64" r="22" fill={TOKENS.sageDark} />
			<g
				stroke={TOKENS.cream}
				strokeWidth="3.5"
				strokeLinecap="round"
				strokeLinejoin="round"
				fill="none"
			>
				<path d="M64 76V64" />
				<path d="M64 64L55 53" />
				<path d="M64 64L73 53" />
			</g>
		</svg>
	);
}

/* V28 — Warm: full golden palette (drops sage entirely) */
function IconSunburstWarm({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill="hsl(38 55% 92%)" />
			<g transform="translate(64 64)" stroke="hsl(28 50% 32%)">
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="20" fill="hsl(28 50% 32%)" />
				<circle r="14" fill="hsl(38 75% 64%)" />
			</g>
		</svg>
	);
}

/* V29 — Minimal: 8 chunky rays on a dark sage plate */
function IconSunburstMinimal({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 8 }, (_, i) => i * 45);
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill={TOKENS.sageDark} />
			<g transform="translate(64 64)" stroke={TOKENS.cream}>
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-48"
						x2="0"
						y2="-30"
						strokeWidth="6"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="19" fill={TOKENS.cream} />
				<circle r="9" fill={TOKENS.sageDark} />
			</g>
		</svg>
	);
}

/* V30 — Radiant: radial-gradient sun, no inner ring */
function IconSunburstRadiant({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	const gid = `srad${size}`;
	return (
		<svg {...svgProps(size, rest)}>
			<defs>
				<radialGradient id={gid}>
					<stop offset="0" stopColor="hsl(38 85% 80%)" />
					<stop offset="0.6" stopColor="hsl(28 50% 48%)" />
					<stop offset="1" stopColor={TOKENS.sageDark} />
				</radialGradient>
			</defs>
			<rect width="128" height="128" rx="28" fill="hsl(35 45% 90%)" />
			<g transform="translate(64 64)" stroke={TOKENS.sageDark}>
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="24" fill={`url(#${gid})`} />
			</g>
		</svg>
	);
}

/* V31 — Curved: rays as gentle arcs (rotation / motion) */
function IconSunburstCurved({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 10 }, (_, i) => i * 36);
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill="hsl(35 45% 90%)" />
			<g transform="translate(64 64)" fill="none" stroke={TOKENS.sageDark}>
				{rays.map((deg) => (
					<path
						key={deg}
						d="M 0 -46 Q 7 -38 0 -32"
						strokeWidth="3"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
				<circle r="20" fill={TOKENS.sageDark} />
				<circle r="13" fill="hsl(35 55% 78%)" />
			</g>
		</svg>
	);
}

/* V32 — Dotted: rays terminate in dots, lighter weight */
function IconSunburstDotted({ size = 128, ...rest }: IconProps) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<svg {...svgProps(size, rest)}>
			<rect width="128" height="128" rx="28" fill="hsl(35 45% 90%)" />
			<g transform="translate(64 64)">
				{rays.map((deg) => (
					<g key={deg} transform={`rotate(${deg})`}>
						<line
							x1="0"
							y1="-44"
							x2="0"
							y2="-32"
							stroke={TOKENS.sageDark}
							strokeWidth="2"
							strokeLinecap="round"
							opacity="0.45"
						/>
						<circle cx="0" cy="-48" r="2.8" fill={TOKENS.sageDark} />
					</g>
				))}
				<circle r="20" fill={TOKENS.sageDark} />
				<circle r="13" fill="hsl(35 55% 78%)" />
			</g>
		</svg>
	);
}

/* ============================================================
   Variant catalog
   ============================================================ */

type Variant = {
	id: string;
	name: string;
	tagline: string;
	rationale: string;
	Component: (p: IconProps) => ReactNode;
	plate?: "light" | "dark" | "sage";
};

const variants: Variant[] = [
	{
		id: "current",
		name: "Previous (shield)",
		tagline: "Three-tone shield, Y cutout — retired",
		rationale:
			"The original mark: sand / sage / dark-sage panels with a Y-shaped cutout reading as two streams converging into one. Kept here for reference now that the brand has moved to the Sunburst.",
		Component: IconCurrent,
		plate: "light",
	},
	{
		id: "mono-sage",
		name: "Mono sage",
		tagline: "One color, same silhouette",
		rationale:
			"Quieter, more 'wordmark-friendly.' Useful in tight UI where 3-tone competes with the rest of the screen.",
		Component: IconMonoSage,
		plate: "light",
	},
	{
		id: "mono-espresso",
		name: "Mono espresso",
		tagline: "Maximum contrast, favicon-first",
		rationale:
			"Best legibility at 16/32px. The fine three-tone disappears at tiny sizes — this stays a crisp silhouette.",
		Component: IconMonoEspresso,
		plate: "light",
	},
	{
		id: "tonal-sage",
		name: "Tonal sage",
		tagline: "Same structure, sage palette",
		rationale:
			"Drops the sandy panel for a unified greenish family. Reads more 'calm/organized', less 'earthy/crafty.'",
		Component: IconTonalSage,
		plate: "light",
	},
	{
		id: "inverted",
		name: "Inverted plate",
		tagline: "Cream on espresso",
		rationale:
			"Strong dark-mode and OG-thumbnail performance. Works as a marketing avatar too (Twitter/X, GitHub).",
		Component: IconInverted,
		plate: "dark",
	},
	{
		id: "stamp",
		name: "Stamp / seal",
		tagline: "Oat-ringed cream circle",
		rationale:
			"Slightly more 'crafted' / editorial — good fit for the brand voice. Plays nicely as a podcast tile or newsletter sigil.",
		Component: IconStamp,
		plate: "light",
	},
	{
		id: "outline",
		name: "Monoline outline",
		tagline: "Line-art, paper-cut",
		rationale:
			"Lightest weight visually. Good for inline UI (toolbar, empty states) where a filled mark would feel heavy.",
		Component: IconOutline,
		plate: "light",
	},
	{
		id: "positive-y",
		name: "Positive Y",
		tagline: "Filled shield + drawn Y",
		rationale:
			"Inverts figure/ground: the Y is the stroke, not the cutout. Easier to recognize at very small sizes than the cutout version.",
		Component: IconPositiveY,
		plate: "light",
	},
	{
		id: "squircle",
		name: "Squircle (cream)",
		tagline: "iOS-style app icon, cream plate",
		rationale:
			"How the icon actually sits on a home screen. Cream plate keeps the brand-warm feel, mark stays the current 3-tone.",
		Component: IconSquircle,
		plate: "sage",
	},
	{
		id: "squircle-sage",
		name: "Squircle (sage)",
		tagline: "iOS-style app icon, sage plate",
		rationale:
			"Higher contrast on a home screen — pops next to the iOS Mail/Calendar icons it'll be sitting beside.",
		Component: IconSquircleSage,
		plate: "light",
	},
	{
		id: "dawn",
		name: "Dawn (Solenne sunrise)",
		tagline: "Concept: name → light",
		rationale:
			"Leans into the 'Solenne ≈ soleil/sunrise' phonetic. Mark sits in a warm dawn gradient. More marketing-flavored than UI-functional.",
		Component: IconDawn,
		plate: "light",
	},
	{
		id: "monogram-s",
		name: "S monogram",
		tagline: "Letterform fallback",
		rationale:
			"For places where a pictorial mark is illegal (some app stores, OG fallbacks). Two-dot accent nods to the converging-streams idea.",
		Component: IconMonogramS,
		plate: "light",
	},
	{
		id: "cal-grid",
		name: "Calendar grid",
		tagline: "Concept: emails → calendar",
		rationale:
			"Adds the literal product metaphor (faint calendar cells under the mark). Probably too busy for favicon — better as og-image direction.",
		Component: IconCalGrid,
		plate: "light",
	},
	{
		id: "favicon-bold",
		name: "Favicon-bold",
		tagline: "Just the Y, chunky strokes",
		rationale:
			"Pure 16px favicon play. Drops the shield, keeps only the recognizable Y on a sage tile — basically a brand sigil for tabs.",
		Component: IconFaviconBold,
		plate: "sage",
	},
	{
		id: "envelope",
		name: "Envelope + Y",
		tagline: "Literal product metaphor",
		rationale:
			"Reads instantly as 'email → calendar.' Cost: more illustrative, less timeless. Useful for paid social thumbnails, not the brand mark itself.",
		Component: IconEnvelope,
		plate: "light",
	},
	{
		id: "orbit",
		name: "Orbit",
		tagline: "Satellites converging on a center",
		rationale:
			"Abstract take on 'many sources, one home.' Three crossed elliptical orbits with satellite dots resolving to a sun. No shield, no Y — reads as a system rather than a container.",
		Component: IconOrbit,
		plate: "light",
	},
	{
		id: "knot",
		name: "Trefoil knot",
		tagline: "Three interlaced loops",
		rationale:
			"Family-ties metaphor without people-shapes. Three colored rings woven together — quiet, geometric, timeless. Holds up at small sizes because the silhouette is just 'three overlapping circles.'",
		Component: IconKnot,
		plate: "light",
	},
	{
		id: "constellation",
		name: "Constellation",
		tagline: "Dots and faint connecting lines",
		rationale:
			"A network of household nodes resolving to one. Very minimal — leans editorial / quiet-luxury rather than app-y. Risk: gets lossy at 16 px because the thin lines drop out.",
		Component: IconConstellation,
		plate: "light",
	},
	{
		id: "vesica",
		name: "Vesica",
		tagline: "Two overlapping circles",
		rationale:
			"Two worlds (work / home, parents / kids, inbox / calendar) intersecting. The shared lens in the middle is the product. Elemental geometric mark — ages well, photocopies well.",
		Component: IconVesica,
		plate: "light",
	},
	{
		id: "aperture",
		name: "Aperture",
		tagline: "Iris blades around a core",
		rationale:
			"A camera-iris / focus metaphor: many blades cooperating to frame one thing. Distinctive silhouette, but the radial detail can muddy at favicon sizes.",
		Component: IconAperture,
		plate: "light",
	},
	{
		id: "bloom",
		name: "Bloom",
		tagline: "Five petals, one center",
		rationale:
			"Soft, botanical, warm — closer to a wellness brand than a productivity one. Petals double as household members. Less 'calendar' than the others; more 'lifestyle.'",
		Component: IconBloom,
		plate: "light",
	},
	{
		id: "prism",
		name: "Prism",
		tagline: "Beam in, spectrum out",
		rationale:
			"Inverts the convergence story: one input fanning into a colored spectrum. Interesting as a marketing mark for 'one inbox, many people informed' — busy for a favicon.",
		Component: IconPrism,
		plate: "light",
	},
	{
		id: "waveform",
		name: "Waveform",
		tagline: "Nested arcs, increasing amplitude",
		rationale:
			"Reads as a signal or pulse — the rhythm of a household week. Three stacked arcs with one anchoring dot. Minimal, modern, no overt metaphor; works as a sigil more than an illustration.",
		Component: IconWaveform,
		plate: "light",
	},
	{
		id: "sunburst",
		name: "Sunburst — current baseline",
		tagline: "Twelve rays around a sun",
		rationale:
			"The mark shipping today across marketing/web/mobile. Phonetic play on Solenne ≈ soleil; twelve rays nods to twelve months. Distinct, ownable, and reads as a sun at any size. Generated assets live in /public (web/marketing) and apps/mobile/assets — regenerate via `pnpm build:icons`.",
		Component: IconSunburst,
		plate: "light",
	},
	{
		id: "sunburst-bare",
		name: "Sunburst · bare (transparent)",
		tagline: "Same two-tone, no plate",
		rationale:
			"Drops the cream squircle so the favicon / inline mark sits directly on the host background. Works great on the cream marketing bg or any neutral surface, but on dark UI the sage-dark rays disappear — use the dark-plate version for those contexts.",
		Component: IconSunburstBare,
		plate: "light",
	},
	{
		id: "sunburst-bare-mono",
		name: "Sunburst · bare mono",
		tagline: "Single sage-dark color, no plate",
		rationale:
			"Drops both the plate and the warm-gold center. Just sage-dark rays + sage-dark filled sun. Reads as a cleaner silhouette at favicon size — at 16 px the gold center is barely visible anyway, so simplifying it doesn't lose much.",
		Component: IconSunburstBareMono,
		plate: "light",
	},
	{
		id: "sunburst-bare-current",
		name: "Sunburst · currentColor",
		tagline: "Inherits CSS color, no plate",
		rationale:
			"All strokes/fills use currentColor so the mark picks up the surrounding text color. Ideal for inline UI (sidebar logo, login button) — switches between cream-on-dark and sage-on-cream automatically with theme. The inner sun renders as a low-opacity tint of the same color.",
		Component: IconSunburstBareCurrent,
		plate: "light",
	},
	{
		id: "sunburst-bare-ring",
		name: "Sunburst · ring",
		tagline: "Rays + hollow ring core",
		rationale:
			"Lightest weight transparent variant — rays plus a stroke-only sun (no filled center). Feels more like a hand-drawn sigil than a solid emblem. Risk: the thin ring may disappear at 16 px favicon size.",
		Component: IconSunburstBareRing,
		plate: "light",
	},
	{
		id: "sunrise",
		name: "Sunrise",
		tagline: "Half sun on a horizon",
		rationale:
			"The sunburst as a sunrise — sun cresting a horizon line with rays only on the upper half. Stronger 'morning / fresh start' read than the full sunburst, and the horizon adds a calmer base. Doubles down on the dawn metaphor.",
		Component: IconSunrise,
		plate: "light",
	},
	{
		id: "sunburst-tapered",
		name: "Sunburst · tapered",
		tagline: "Triangular rays, more decisive",
		rationale:
			"Same twelve-ray composition, but each ray is a filled triangle instead of a stroke. Reads more deliberate / monogrammed — closer to an emblem than a sketch. Holds shape at small sizes because the rays have visible width all the way in.",
		Component: IconSunburstTapered,
		plate: "light",
	},
	{
		id: "sunburst-alt",
		name: "Sunburst · alternating",
		tagline: "Sixteen rays, two lengths",
		rationale:
			"Doubles the ray count but alternates short/long with thinner strokes on the shorts. More visual texture — feels closer to a vintage compass rose or seal than a flat icon. Risk: the fine alternates drop out at 16 px.",
		Component: IconSunburstAlt,
		plate: "light",
	},
	{
		id: "sunburst-y",
		name: "Sunburst · Y core",
		tagline: "Sun with the brand Y inside",
		rationale:
			"Bridges the two directions on this page — the soleil sunburst on the outside, the two-streams-converge Y reversed out of the sun in the middle. Brings the product story back without giving up the sun mark.",
		Component: IconSunburstY,
		plate: "light",
	},
	{
		id: "sunburst-warm",
		name: "Sunburst · warm",
		tagline: "Golden palette, no sage",
		rationale:
			"Same composition, fully warm: deep amber rays and a honey core. Reads as 'sun' more immediately than the sage version — at the cost of stepping further from the rest of the brand palette. Marketing-flavored.",
		Component: IconSunburstWarm,
		plate: "light",
	},
	{
		id: "sunburst-minimal",
		name: "Sunburst · minimal",
		tagline: "Eight bold rays, dark plate",
		rationale:
			"Strips the count to eight and thickens the strokes, on a dark sage plate with a cream sun. Optimized for tiny sizes and app-icon contexts — the silhouette survives at 16 px where the 12-ray versions get noisy.",
		Component: IconSunburstMinimal,
		plate: "sage",
	},
	{
		id: "sunburst-radiant",
		name: "Sunburst · radiant",
		tagline: "Gradient sun, no inner ring",
		rationale:
			"Drops the two-circle core in favor of a single radial-gradient orb — bright center fading through amber into sage. Softer, more 'glow' than 'emblem.' Good for hero / OG image use; busier than the others at favicon size.",
		Component: IconSunburstRadiant,
		plate: "light",
	},
	{
		id: "sunburst-curved",
		name: "Sunburst · curved",
		tagline: "Rays as arcs, hint of rotation",
		rationale:
			"Replaces straight rays with gentle arcs that all curve the same direction — implies rotation, like a slow pinwheel or a clock face waking up. Distinctive silhouette, and the curve makes it feel less generic-sun.",
		Component: IconSunburstCurved,
		plate: "light",
	},
	{
		id: "sunburst-dotted",
		name: "Sunburst · dotted",
		tagline: "Rays terminate in dots",
		rationale:
			"Rays fade into dots at the tip — quieter, more editorial than the line-only version. Feels like a hand-set seal. The faint stems may drop out at 16 px, leaving only a ring of dots around the sun — which is its own (still recognizable) look.",
		Component: IconSunburstDotted,
		plate: "light",
	},
];

/* ============================================================
   Layout primitives
   ============================================================ */

function Plate({
	tone = "light",
	size,
	children,
}: {
	tone?: "light" | "dark" | "sage";
	size: number;
	children: ReactNode;
}) {
	const bg =
		tone === "dark"
			? TOKENS.espresso
			: tone === "sage"
				? TOKENS.sageLight
				: TOKENS.cream;
	return (
		<div
			className="flex items-center justify-center rounded-2xl ring-1 ring-oat"
			style={{ background: bg, width: size + 24, height: size + 24 }}
		>
			{children}
		</div>
	);
}

function SizeRow({ Component }: { Component: (p: IconProps) => ReactNode }) {
	const sizes = [16, 24, 32, 48, 64];
	return (
		<div className="flex items-end gap-4">
			{sizes.map((s) => (
				<div key={s} className="flex flex-col items-center gap-1.5">
					<div
						className="flex items-center justify-center rounded-md bg-cream ring-1 ring-oat"
						style={{ width: s + 8, height: s + 8 }}
					>
						<Component size={s} />
					</div>
					<span className="font-mono text-[10px] text-espresso-50">{s}px</span>
				</div>
			))}
		</div>
	);
}

function BrowserTab({ Component, label }: { Component: (p: IconProps) => ReactNode; label: string }) {
	return (
		<div className="inline-flex max-w-[260px] items-center gap-2 rounded-t-lg bg-surface px-3 py-2 ring-1 ring-oat">
			<Component size={16} />
			<span className="truncate text-[12px] text-espresso-75">{label}</span>
			<span className="ml-1 text-espresso-50">×</span>
		</div>
	);
}

function HomeScreen({ Component }: { Component: (p: IconProps) => ReactNode }) {
	const peers: { label: string; bg: string; emoji: string }[] = [
		{ label: "Mail", bg: "linear-gradient(180deg,#5BC0F8,#1E7BE0)", emoji: "✉︎" },
		{ label: "Calendar", bg: "#fff", emoji: "17" },
		{ label: "Notes", bg: "linear-gradient(180deg,#FEF3B0,#F5D54B)", emoji: "≡" },
	];
	return (
		<div className="rounded-3xl bg-gradient-to-b from-[#1f2937] to-[#0f172a] p-5">
			<div className="grid grid-cols-4 gap-4">
				<div className="flex flex-col items-center gap-1.5">
					<Component size={60} />
					<span className="text-[11px] text-white/90">Solenne</span>
				</div>
				{peers.map((p) => (
					<div key={p.label} className="flex flex-col items-center gap-1.5">
						<div
							className="flex h-[60px] w-[60px] items-center justify-center rounded-[14px] text-2xl font-bold text-espresso shadow-sm"
							style={{ background: p.bg }}
						>
							{p.emoji}
						</div>
						<span className="text-[11px] text-white/90">{p.label}</span>
					</div>
				))}
			</div>
		</div>
	);
}

function VariantCard({ v }: { v: Variant }) {
	const { Component } = v;
	return (
		<section
			id={v.id}
			className="rounded-3xl border border-oat bg-surface p-8 shadow-sm"
		>
			<header className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
				<div>
					<h2 className="font-display text-2xl font-medium tracking-tight text-espresso">
						{v.name}
					</h2>
					<p className="m-0 mt-1 text-sm italic text-espresso-50">{v.tagline}</p>
				</div>
				<code className="rounded-md bg-oat-light px-2 py-1 font-mono text-xs text-espresso-75">
					#{v.id}
				</code>
			</header>

			<div className="grid gap-8 lg:grid-cols-[auto_1fr]">
				{/* Hero plate */}
				<div className="flex flex-col items-center gap-3">
					<Plate tone={v.plate ?? "light"} size={160}>
						<Component size={160} />
					</Plate>
					<span className="font-mono text-[11px] text-espresso-50">
						160 · on {v.plate ?? "light"}
					</span>
				</div>

				<div className="flex flex-col gap-6">
					<p className="m-0 max-w-2xl text-base leading-relaxed text-espresso-75">
						{v.rationale}
					</p>

					<div>
						<p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wider text-espresso-50">
							Favicon legibility
						</p>
						<SizeRow Component={Component} />
					</div>

					<div className="flex flex-wrap gap-3">
						<div>
							<p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wider text-espresso-50">
								Browser tab
							</p>
							<BrowserTab Component={Component} label="Solenne — family calendar" />
						</div>
					</div>

					<div>
						<p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wider text-espresso-50">
							iOS home screen
						</p>
						<HomeScreen Component={Component} />
					</div>
				</div>
			</div>
		</section>
	);
}

/* ============================================================
   Transparency comparison matrix
   ============================================================ */

type TransparentEntry = {
	id: string;
	label: string;
	note: string;
	Component: (p: IconProps) => ReactNode;
};

const transparentEntries: TransparentEntry[] = [
	{
		id: "sunburst-bare",
		label: "Two-tone",
		note: "sage rays + gold center",
		Component: IconSunburstBare,
	},
	{
		id: "sunburst-bare-mono",
		label: "Mono",
		note: "sage only, no gold",
		Component: IconSunburstBareMono,
	},
	{
		id: "sunburst-bare-current",
		label: "currentColor",
		note: "inherits CSS color",
		Component: IconSunburstBareCurrent,
	},
	{
		id: "sunburst-bare-ring",
		label: "Ring",
		note: "rays + hollow sun",
		Component: IconSunburstBareRing,
	},
];

const transparencyBackdrops: { label: string; bg: string; fg: string; ring: string }[] = [
	{ label: "Cream (marketing)", bg: "#F0EDE7", fg: TOKENS.sageDark, ring: TOKENS.oat },
	{ label: "White", bg: "#FFFFFF", fg: TOKENS.sageDark, ring: TOKENS.oat },
	{ label: "Sage", bg: TOKENS.sageLight, fg: TOKENS.sageDark, ring: TOKENS.sage },
	{ label: "Espresso (dark)", bg: TOKENS.espresso, fg: TOKENS.cream, ring: TOKENS.espresso75 },
];

function TransparencyMatrix() {
	const sizes = [16, 32, 64];
	return (
		<section className="mb-16 rounded-3xl border border-oat bg-surface p-8 shadow-sm">
			<div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
				<div>
					<h2 className="m-0 font-display text-xl font-medium text-espresso">
						Transparent variants · backdrop matrix
					</h2>
					<p className="m-0 mt-1 max-w-2xl text-sm text-espresso-50">
						How each plate-less variant reads on cream / white / sage / espresso. The{" "}
						<code className="rounded bg-oat-light px-1 py-0.5 text-[11px]">currentColor</code>{" "}
						row inherits the swatch's foreground color, so it auto-adapts to dark backgrounds.
					</p>
				</div>
			</div>
			<div className="space-y-6">
				{transparentEntries.map((entry) => {
					const { Component } = entry;
					return (
						<div key={entry.id}>
							<div className="mb-2 flex items-baseline gap-2">
								<span className="font-display text-base font-medium text-espresso">
									{entry.label}
								</span>
								<span className="text-xs italic text-espresso-50">{entry.note}</span>
								<a
									href={`#${entry.id}`}
									className="ml-auto text-[11px] text-espresso-50 no-underline hover:text-sage-dark"
								>
									full card ↓
								</a>
							</div>
							<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
								{transparencyBackdrops.map((bd) => (
									<div
										key={bd.label}
										className="flex flex-col gap-2 rounded-2xl p-4"
										style={{ background: bd.bg, color: bd.fg, boxShadow: `inset 0 0 0 1px ${bd.ring}` }}
									>
										<span className="text-[10px] font-medium uppercase tracking-wider opacity-70">
											{bd.label}
										</span>
										<div className="flex items-end gap-3">
											{sizes.map((s) => (
												<div key={s} className="flex flex-col items-center gap-1">
													<Component size={s} />
													<span className="font-mono text-[9px] opacity-60">
														{s}px
													</span>
												</div>
											))}
										</div>
									</div>
								))}
							</div>
						</div>
					);
				})}
			</div>
		</section>
	);
}

/* ============================================================
   Page
   ============================================================ */

export function IconsPage() {
	return (
		<div className="min-h-screen bg-[#F0EDE7] py-16">
			<div className="mx-auto max-w-[1200px] px-6">
				<header className="mb-12">
					<p className="text-xs font-medium uppercase tracking-wider text-espresso-50">
						Dev only · not linked from the site
					</p>
					<h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-espresso">
						Icon & favicon explorations
					</h1>
					<p className="mt-3 max-w-3xl text-base leading-relaxed text-espresso-50">
						Variants generated in code (SVG), riffing on the current
						three-tone shield with its Y-shaped cutout — the two-streams-into-one
						idea that maps to the product (school inboxes → one family
						calendar). Each variant is shown at 16/24/32/48/64 px for favicon
						legibility, in a fake browser tab, and on an iOS home screen
						between Mail / Calendar / Notes so we can see how it actually
						competes for attention.
					</p>
					<nav className="mt-6 flex flex-wrap gap-2">
						{variants.map((v) => (
							<a
								key={v.id}
								href={`#${v.id}`}
								className="rounded-full border border-oat bg-cream px-3 py-1.5 text-xs font-medium text-espresso-75 no-underline hover:bg-sage-light hover:text-sage-dark"
							>
								{v.name}
							</a>
						))}
					</nav>
				</header>

				{/* Side-by-side compare strip */}
				<section className="mb-16 rounded-3xl border border-oat bg-surface p-8 shadow-sm">
					<h2 className="m-0 font-display text-xl font-medium text-espresso">
						All variants · 32 px
					</h2>
					<p className="m-0 mt-1 text-sm text-espresso-50">
						How they read at favicon size, side by side.
					</p>
					<div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-4">
						{variants.map((v) => {
							const { Component } = v;
							return (
								<a
									key={v.id}
									href={`#${v.id}`}
									className="flex flex-col items-center gap-2 rounded-2xl border border-oat bg-cream p-3 no-underline transition hover:bg-sage-light"
								>
									<div className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface ring-1 ring-oat">
										<Component size={32} />
									</div>
									<span className="text-center text-[11px] font-medium leading-tight text-espresso">
										{v.name}
									</span>
								</a>
							);
						})}
					</div>
				</section>

				<TransparencyMatrix />

				<div className="space-y-10">
					{variants.map((v) => (
						<VariantCard key={v.id} v={v} />
					))}
				</div>

				<footer className="mt-20 text-center text-xs text-espresso-50">
					End of icon explorations.
				</footer>
			</div>
		</div>
	);
}
