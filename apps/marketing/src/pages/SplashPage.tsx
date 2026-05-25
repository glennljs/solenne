import { useState, type ReactNode } from "react";

/**
 * Dev-only page for designing the mobile app splash screen in code.
 * Not pre-rendered, not linked from anywhere. Visit /splash in dev.
 *
 * Each variant has two renders: a full-device design (1179×2556, preview only)
 * and a tight logo Lockup (760×620) — the lockup is what actually ships.
 *
 * Why the lockup: expo-splash-screen does NOT stretch `image` to fill the
 * screen. It centers it at `imageWidth` (default 200dp) on a flat
 * `backgroundColor`. Screenshot a full device frame and the mark scales down to
 * a speck; screenshot the lockup and it lands at a sensible size.
 *
 * To export: in DevTools, right-click the "Export asset" element → "Capture
 * node screenshot", save as apps/mobile/assets/splash.png. Then set imageWidth
 * + backgroundColor in app.json to the values shown next to the lockup.
 */

/* ============================================================
   Device + tokens (mirrors styles.css / app.json splash)
   ============================================================ */
const DEVICE = { w: 1179, h: 2556 };

const T = {
	cream: "hsl(39 30% 97%)",
	splashBg: "#F1E7DA", // app.json splash backgroundColor
	oat: "hsl(36 20% 87%)",
	stone: "hsl(33 12% 72%)",
	espresso: "hsl(40 16% 10%)",
	espresso75: "hsl(40 16% 25%)",
	espresso50: "hsl(40 12% 45%)",
	sage: "hsl(128 15% 42%)",
	sageLight: "hsl(128 14% 88%)",
	sageDark: "hsl(128 18% 30%)",
	rayGreen: "#3F5A42", // brand-mark.svg ray color
	warmCore: "#E6CCA8", // brand-mark.svg inner core
	gold: "hsl(35 60% 70%)",
};

const DISPLAY = "'Fraunces', Georgia, serif";
const BODY = "'DM Sans', system-ui, sans-serif";

/* ============================================================
   Sunburst mark — reusable SVG group (matches /brand-mark.svg)
   Geometry is authored around r≈50; `scale` blows it up cleanly,
   carrying stroke-width with it so proportions hold at any size.
   ============================================================ */
function Sunburst({
	cx,
	cy,
	scale = 1,
	rayColor = T.rayGreen,
	sunColor = T.rayGreen,
	coreColor = T.warmCore,
	strokeWidth = 3.5,
}: {
	cx: number;
	cy: number;
	scale?: number;
	rayColor?: string;
	sunColor?: string;
	coreColor?: string;
	strokeWidth?: number;
}) {
	const rays = Array.from({ length: 12 }, (_, i) => i * 30);
	return (
		<g transform={`translate(${cx} ${cy}) scale(${scale})`}>
			<g stroke={rayColor}>
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-50"
						x2="0"
						y2="-32"
						strokeWidth={strokeWidth}
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
			</g>
			<circle r="20" fill={sunColor} />
			<circle r="14" fill={coreColor} />
		</g>
	);
}

/* Half-sun cresting a horizon — rays on the upper hemisphere only */
function SunHorizon({
	cx,
	cy,
	scale = 1,
	rayColor,
	sunColor,
	coreColor,
}: {
	cx: number;
	cy: number;
	scale?: number;
	rayColor: string;
	sunColor: string;
	coreColor: string;
}) {
	const rays = Array.from({ length: 7 }, (_, i) => (i - 3) * 24);
	return (
		<g transform={`translate(${cx} ${cy}) scale(${scale})`}>
			<g stroke={rayColor}>
				{rays.map((deg) => (
					<line
						key={deg}
						x1="0"
						y1="-58"
						x2="0"
						y2="-34"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${deg})`}
					/>
				))}
			</g>
			{/* clip the sun to the area above the horizon (y <= 0) */}
			<clipPath id={`horizon-${cx}-${cy}`}>
				<rect x="-60" y="-60" width="120" height="60" />
			</clipPath>
			<g clipPath={`url(#horizon-${cx}-${cy})`}>
				<circle r="22" fill={sunColor} />
				<circle r="14" fill={coreColor} />
			</g>
		</g>
	);
}

/* ============================================================
   Variant SVGs — each fills the device viewBox
   ============================================================ */
type SplashProps = { width: number };

function svgShell(children: ReactNode, key?: string) {
	return (
		<svg
			key={key}
			viewBox={`0 0 ${DEVICE.w} ${DEVICE.h}`}
			width="100%"
			height="100%"
			xmlns="http://www.w3.org/2000/svg"
			style={{ display: "block" }}
		>
			{children}
		</svg>
	);
}

const CX = DEVICE.w / 2;

/* V1 — Classic: today's warm cream splash, mark + wordmark */
function SplashClassic(_p: SplashProps) {
	return svgShell(
		<>
			<rect width={DEVICE.w} height={DEVICE.h} fill={T.splashBg} />
			<Sunburst cx={CX} cy={1080} scale={4.2} />
			<text
				x={CX}
				y={1430}
				textAnchor="middle"
				style={{ fontFamily: DISPLAY, fontSize: 150, fontWeight: 500, letterSpacing: "-3px" }}
				fill={T.espresso}
			>
				Solenne
			</text>
			<text
				x={CX}
				y={1530}
				textAnchor="middle"
				style={{ fontFamily: BODY, fontSize: 40, fontWeight: 500, letterSpacing: "6px" }}
				fill={T.espresso50}
			>
				FAMILY LIFE, FINALLY ORGANIZED
			</text>
		</>,
	);
}

/* V2 — Dawn: warm-to-sage vertical gradient, mark centered */
function SplashDawn(_p: SplashProps) {
	return svgShell(
		<>
			<defs>
				<linearGradient id="dawnbg" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="hsl(35 52% 84%)" />
					<stop offset="0.5" stopColor="hsl(38 34% 92%)" />
					<stop offset="1" stopColor="hsl(128 16% 82%)" />
				</linearGradient>
			</defs>
			<rect width={DEVICE.w} height={DEVICE.h} fill="url(#dawnbg)" />
			<Sunburst cx={CX} cy={1120} scale={4.4} rayColor={T.sageDark} sunColor={T.sageDark} />
			<text
				x={CX}
				y={1500}
				textAnchor="middle"
				style={{ fontFamily: DISPLAY, fontSize: 156, fontWeight: 500, letterSpacing: "-3px" }}
				fill={T.espresso}
			>
				Solenne
			</text>
		</>,
	);
}

/* V3 — Nightfall: espresso plate, cream mark (OLED / dark) */
function SplashDark(_p: SplashProps) {
	return svgShell(
		<>
			<rect width={DEVICE.w} height={DEVICE.h} fill={T.espresso} />
			<Sunburst
				cx={CX}
				cy={1080}
				scale={4.2}
				rayColor={T.cream}
				sunColor={T.cream}
				coreColor={T.gold}
			/>
			<text
				x={CX}
				y={1430}
				textAnchor="middle"
				style={{ fontFamily: DISPLAY, fontSize: 150, fontWeight: 500, letterSpacing: "-3px" }}
				fill={T.cream}
			>
				Solenne
			</text>
			<text
				x={CX}
				y={1530}
				textAnchor="middle"
				style={{ fontFamily: BODY, fontSize: 40, fontWeight: 500, letterSpacing: "6px" }}
				fill="hsl(39 24% 70%)"
			>
				FAMILY LIFE, FINALLY ORGANIZED
			</text>
		</>,
	);
}

/* V4 — Sunrise: half-sun cresting a horizon, wordmark anchored low */
function SplashSunrise(_p: SplashProps) {
	const horizonY = 1180;
	return svgShell(
		<>
			<defs>
				<linearGradient id="skybg" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="hsl(35 56% 82%)" />
					<stop offset="0.55" stopColor="hsl(38 36% 90%)" />
					<stop offset="1" stopColor="hsl(36 26% 95%)" />
				</linearGradient>
			</defs>
			<rect width={DEVICE.w} height={DEVICE.h} fill="url(#skybg)" />
			<SunHorizon
				cx={CX}
				cy={horizonY}
				scale={5}
				rayColor={T.sageDark}
				sunColor={T.sageDark}
				coreColor={T.gold}
			/>
			{/* horizon line */}
			<line
				x1={150}
				y1={horizonY}
				x2={DEVICE.w - 150}
				y2={horizonY}
				stroke={T.sageDark}
				strokeWidth="3"
				strokeLinecap="round"
				opacity="0.5"
			/>
			<text
				x={CX}
				y={1640}
				textAnchor="middle"
				style={{ fontFamily: DISPLAY, fontSize: 150, fontWeight: 500, letterSpacing: "-3px" }}
				fill={T.espresso}
			>
				Solenne
			</text>
			<text
				x={CX}
				y={1740}
				textAnchor="middle"
				style={{ fontFamily: BODY, fontSize: 38, fontWeight: 500, letterSpacing: "6px" }}
				fill={T.espresso50}
			>
				FAMILY LIFE, FINALLY ORGANIZED
			</text>
		</>,
	);
}

/* V5 — Editorial: oversized wordmark, small mark above, quiet luxury */
function SplashEditorial(_p: SplashProps) {
	return svgShell(
		<>
			<rect width={DEVICE.w} height={DEVICE.h} fill={T.cream} />
			<Sunburst cx={CX} cy={1000} scale={2.6} />
			<text
				x={CX}
				y={1320}
				textAnchor="middle"
				style={{ fontFamily: DISPLAY, fontSize: 220, fontWeight: 400, fontStyle: "italic", letterSpacing: "-6px" }}
				fill={T.espresso}
			>
				Solenne
			</text>
		</>,
	);
}

/* ============================================================
   Logo lockup — what actually ships as the splash IMAGE.
   expo-splash-screen centers `image` at `imageWidth` on a solid
   `backgroundColor`; it does NOT stretch the image to fill the
   screen (even with resizeMode "contain"). So the exported asset
   must be a TIGHT logo lockup on a flat bg — not a full device
   canvas — or the mark scales down to a speck on launch.
   ============================================================ */
const LOCK = { w: 760, h: 620 };
const LCX = LOCK.w / 2;
// -> app.json plugins → expo-splash-screen → imageWidth (logo width in dp)
export const SPLASH_IMAGE_WIDTH = 220;

function StandardLockup({
	bg,
	rayColor = T.rayGreen,
	sunColor = T.rayGreen,
	coreColor = T.warmCore,
	markScale = 2.8,
	wordColor = T.espresso,
	wordSize = 130,
	italic = false,
	sub = "FAMILY LIFE, FINALLY ORGANIZED",
	subColor = T.espresso50,
}: {
	bg: string;
	rayColor?: string;
	sunColor?: string;
	coreColor?: string;
	markScale?: number;
	wordColor?: string;
	wordSize?: number;
	italic?: boolean;
	sub?: string | null;
	subColor?: string;
}) {
	const markR = 50 * markScale;
	const gap1 = 44; // mark → wordmark
	const gap2 = 20; // wordmark → subtitle
	const capRatio = 0.72;
	const descRatio = 0.2;
	const subSize = 30;

	// Lay the stack out from y=0, then vertically center it in the canvas.
	const markBottom0 = 2 * markR;
	const wordBaseline0 = markBottom0 + gap1 + wordSize * capRatio;
	const subBaseline0 = wordBaseline0 + wordSize * descRatio + gap2 + subSize * capRatio;
	const contentBottom0 = sub
		? subBaseline0 + subSize * descRatio
		: wordBaseline0 + wordSize * descRatio;
	const offsetY = (LOCK.h - contentBottom0) / 2;

	return (
		<svg
			viewBox={`0 0 ${LOCK.w} ${LOCK.h}`}
			width="100%"
			height="100%"
			xmlns="http://www.w3.org/2000/svg"
			style={{ display: "block" }}
		>
			<rect width={LOCK.w} height={LOCK.h} fill={bg} />
			<Sunburst
				cx={LCX}
				cy={offsetY + markR}
				scale={markScale}
				rayColor={rayColor}
				sunColor={sunColor}
				coreColor={coreColor}
			/>
			<text
				x={LCX}
				y={offsetY + wordBaseline0}
				textAnchor="middle"
				style={{
					fontFamily: DISPLAY,
					fontSize: wordSize,
					fontWeight: italic ? 400 : 500,
					fontStyle: italic ? "italic" : "normal",
					letterSpacing: "-3px",
				}}
				fill={wordColor}
			>
				Solenne
			</text>
			{sub && (
				<text
					x={LCX}
					y={offsetY + subBaseline0}
					textAnchor="middle"
					style={{ fontFamily: BODY, fontSize: subSize, fontWeight: 500, letterSpacing: "5px" }}
					fill={subColor}
				>
					{sub}
				</text>
			)}
		</svg>
	);
}

/* ============================================================
   Catalog
   ============================================================ */
type Variant = {
	id: string;
	name: string;
	tagline: string;
	rationale: string;
	/** Flat color the lockup sits on — must match app.json splash backgroundColor. */
	bg: string;
	/** Full-screen design — preview only, NOT the exported asset. */
	Component: (p: SplashProps) => ReactNode;
	/** Tight logo lockup — this is what you screenshot and ship. */
	Lockup: () => ReactNode;
};

const variants: Variant[] = [
	{
		id: "classic",
		name: "Classic",
		tagline: "Warm cream, mark + wordmark",
		rationale:
			"Closest to what ships today (app.json splash bg #F1E7DA). Sunburst centered with the Fraunces wordmark beneath and a quiet tracked subtitle. Safe, on-brand, instantly recognizable.",
		bg: T.splashBg,
		Component: SplashClassic,
		Lockup: () => <StandardLockup bg={T.splashBg} />,
	},
	{
		id: "dawn",
		name: "Dawn",
		tagline: "Warm-to-sage gradient",
		rationale:
			"Leans into the Solenne ≈ soleil read with a sunrise gradient from warm sand into sage. Mark switches to mono sage-dark so it holds against the lighter top. More atmospheric than the flat cream. Note: the splash API uses a single flat backgroundColor, so the lockup sits on a solid sand — the gradient can't carry to the launch screen.",
		bg: "hsl(38 34% 92%)",
		Component: SplashDawn,
		Lockup: () => (
			<StandardLockup bg="hsl(38 34% 92%)" rayColor={T.sageDark} sunColor={T.sageDark} sub={null} />
		),
	},
	{
		id: "nightfall",
		name: "Nightfall",
		tagline: "Espresso plate, cream mark",
		rationale:
			"Dark-mode / OLED splash: espresso background with a cream sunburst and a warm-gold core. Feels premium and reduces the white flash on launch. Set app.json splash backgroundColor to the espresso value below.",
		bg: T.espresso,
		Component: SplashDark,
		Lockup: () => (
			<StandardLockup
				bg={T.espresso}
				rayColor={T.cream}
				sunColor={T.cream}
				coreColor={T.gold}
				wordColor={T.cream}
				subColor="hsl(39 24% 70%)"
			/>
		),
	},
	{
		id: "sunrise",
		name: "Sunrise",
		tagline: "Half-sun on a horizon",
		rationale:
			"The mark reimagined as a sun cresting a horizon line, rays on the upper half only. The horizon is a full-screen device; as a centered splash lockup it falls back to the standard mark on flat sand.",
		bg: "hsl(36 30% 90%)",
		Component: SplashSunrise,
		Lockup: () => (
			<StandardLockup
				bg="hsl(36 30% 90%)"
				rayColor={T.sageDark}
				sunColor={T.sageDark}
				coreColor={T.gold}
			/>
		),
	},
	{
		id: "editorial",
		name: "Editorial",
		tagline: "Oversized italic wordmark",
		rationale:
			"Quiet-luxury direction: an oversized italic Fraunces 'Solenne' carries the screen, with a small mark above and lots of negative space. Reads more lifestyle/editorial than app-y — distinctive but less literal.",
		bg: T.cream,
		Component: SplashEditorial,
		Lockup: () => (
			<StandardLockup bg={T.cream} markScale={2.0} wordSize={150} italic sub={null} />
		),
	},
];

/* ============================================================
   Page
   ============================================================ */
export function SplashPage() {
	const [activeId, setActiveId] = useState<string>(variants[0].id);
	const active = variants.find((v) => v.id === activeId) ?? variants[0];
	const Active = active.Component;
	const thumbW = 132;
	const thumbH = Math.round((thumbW * DEVICE.h) / DEVICE.w);

	return (
		<div className="min-h-screen bg-[#F0EDE7]">
			<div className="flex min-h-screen">
				{/* Sidebar */}
				<aside className="sticky top-0 flex h-screen w-72 shrink-0 flex-col border-r border-oat bg-cream px-5 py-8">
					<div>
						<p className="m-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
							Dev only
						</p>
						<h1 className="m-0 mt-1 font-display text-xl font-medium tracking-tight text-espresso">
							Splash screens
						</h1>
						<p className="m-0 mt-2 text-xs leading-snug text-espresso-50">
							Mobile launch screen, drawn in code at {DEVICE.w}×{DEVICE.h} (iPhone @3x).
						</p>
					</div>
					<nav className="mt-6 flex flex-1 flex-col gap-2 overflow-y-auto">
						{variants.map((v) => {
							const isActive = v.id === activeId;
							const Thumb = v.Component;
							return (
								<button
									key={v.id}
									type="button"
									onClick={() => setActiveId(v.id)}
									className={`flex items-center gap-3 rounded-lg border px-2.5 py-2 text-left transition-colors ${
										isActive
											? "border-sage/40 bg-sage-light"
											: "border-transparent hover:bg-oat-light"
									}`}
								>
									<div
										className="shrink-0 overflow-hidden rounded-md ring-1 ring-oat"
										style={{ width: thumbW * 0.42, height: thumbH * 0.42 }}
									>
										<div style={{ width: thumbW * 0.42, height: thumbH * 0.42 }}>
											<Thumb width={thumbW * 0.42} />
										</div>
									</div>
									<div className="min-w-0">
										<span className="block text-sm font-medium leading-snug text-espresso">
											{v.name}
										</span>
										<span className="mt-0.5 block text-[11px] leading-snug text-espresso-50">
											{v.tagline}
										</span>
									</div>
								</button>
							);
						})}
					</nav>
					<p className="mt-6 text-[11px] leading-snug text-espresso-50">
						Tip: right-click the "Export asset" lockup → "Capture node screenshot", save as
						apps/mobile/assets/splash.png. The splash API centers this logo at imageWidth on a
						flat backgroundColor — don't screenshot a full device frame, or the mark shrinks to a
						speck.
					</p>
				</aside>

				{/* Detail */}
				<main className="flex-1 overflow-x-auto">
					<div className="mx-auto max-w-[1100px] px-10 py-12">
						<header className="mb-8">
							<p className="m-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage">
								{active.tagline}
							</p>
							<h2 className="m-0 mt-2 font-display text-3xl font-medium tracking-tight text-espresso">
								{active.name}
							</h2>
							<p className="m-0 mt-3 max-w-2xl text-sm leading-relaxed text-espresso-75">
								{active.rationale}
							</p>
							<span className="mt-4 inline-block rounded-full border border-oat bg-cream px-3 py-1.5 font-mono text-xs text-espresso-75">
								{DEVICE.w}×{DEVICE.h} · iPhone 15/16 @3x
							</span>
						</header>

						<div className="flex flex-wrap items-start gap-10">
							{/* Fit-to-screen preview: how the whole launch screen reads */}
							<div>
								<p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-espresso-50">
									Launch preview (full screen)
								</p>
								<div
									className="overflow-hidden rounded-[40px] shadow-xl ring-1 ring-oat"
									style={{ width: 320, height: Math.round((320 * DEVICE.h) / DEVICE.w) }}
								>
									<Active width={320} />
								</div>
							</div>

							{/* The actual exported asset: a tight logo lockup, not a device frame */}
							<div>
								<p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-espresso-50">
									Export asset · {LOCK.w}×{LOCK.h} · screenshot THIS
								</p>
								<div
									data-screenshot-target
									className="rounded-2xl ring-1 ring-oat"
									style={{ width: LOCK.w, height: LOCK.h }}
								>
									{active.Lockup()}
								</div>
								<div className="mt-3 max-w-[640px] rounded-lg border border-oat bg-cream px-4 py-3 font-mono text-[11px] leading-relaxed text-espresso-75">
									<span className="text-espresso-50">app.json → expo-splash-screen:</span>
									<br />
									image: ./assets/splash.png
									<br />
									imageWidth: {SPLASH_IMAGE_WIDTH}
									<br />
									backgroundColor: {active.bg}
									<br />
									resizeMode: contain
								</div>
							</div>
						</div>

						<footer className="mt-16 text-center text-xs text-espresso-50">
							End of {active.name} splash.
						</footer>
					</div>
				</main>
			</div>
		</div>
	);
}
