/**
 * Dev-only page for screenshotting Facebook ad creatives.
 * Not pre-rendered, not linked from anywhere. Visit /ads in dev.
 *
 * Each ad has three aspect-ratio variants rendered at exact pixel dimensions
 * so a screenshot of the framed element is upload-ready.
 */

import { useState, type ReactNode } from "react";
import {
	ads,
	FORMATS,
	AdCtaProvider,
	AdFrame,
	CopyBlock,
	type FormatId,
} from "@/components/ads/shared";
import { PictureDay_Square, PictureDay_Vertical, PictureDay_Horizontal } from "@/components/ads/campaigns/PictureDay";
import { BuriedParagraph_Square, BuriedParagraph_Vertical, BuriedParagraph_Horizontal } from "@/components/ads/campaigns/BuriedParagraph";
import { IMessage_Square, IMessage_Vertical, IMessage_Horizontal } from "@/components/ads/campaigns/IMessage";
import { EvenTheFlyer_Square, EvenTheFlyer_Vertical, EvenTheFlyer_Horizontal } from "@/components/ads/campaigns/EvenTheFlyer";
import { InboxToCalendar_Square, InboxToCalendar_Vertical, InboxToCalendar_Horizontal } from "@/components/ads/campaigns/InboxToCalendar";
import { ThreeSteps_Square, ThreeSteps_Vertical, ThreeSteps_Horizontal } from "@/components/ads/campaigns/ThreeSteps";
import { OneEmail_Square, OneEmail_Vertical, OneEmail_Horizontal } from "@/components/ads/campaigns/OneEmail";
import { FeatureGrid_Square, FeatureGrid_Vertical, FeatureGrid_Horizontal } from "@/components/ads/campaigns/FeatureGrid";
import { MastersDegree_Square, MastersDegree_Vertical, MastersDegree_Horizontal } from "@/components/ads/campaigns/MastersDegree";
import { Words1247_Square, Words1247_Vertical, Words1247_Horizontal } from "@/components/ads/campaigns/Words1247";
import { StatisticallySpiritually_Square, StatisticallySpiritually_Vertical, StatisticallySpiritually_Horizontal } from "@/components/ads/campaigns/StatisticallySpiritually";
import { FieldTripDay_Square, FieldTripDay_Vertical, FieldTripDay_Horizontal } from "@/components/ads/campaigns/FieldTripDay";
import { AskAnything_Square, AskAnything_Vertical, AskAnything_Horizontal } from "@/components/ads/campaigns/AskAnything";
import { ShowsBeforeSaves_Square, ShowsBeforeSaves_Vertical, ShowsBeforeSaves_Horizontal } from "@/components/ads/campaigns/ShowsBeforeSaves";
import { TellItDone_Square, TellItDone_Vertical, TellItDone_Horizontal } from "@/components/ads/campaigns/TellItDone";

type AdRenderers = Record<FormatId, () => ReactNode>;

const STANDARD_CTA_OPTIONS = [
	"Learn More",
	"Sign Up",
	"Get Started",
	"Try Now",
	"Start Free Trial",
	"Install now",
] as const;

type StandardCta = (typeof STANDARD_CTA_OPTIONS)[number];

const FALLBACK_CTA: StandardCta = "Start Free Trial";

function isStandardCta(value: string): value is StandardCta {
	return STANDARD_CTA_OPTIONS.includes(value as StandardCta);
}

function getInitialCta(ad: (typeof ads)[number]): StandardCta {
	return isStandardCta(ad.copy.cta) ? ad.copy.cta : FALLBACK_CTA;
}

// Ads that stay in the primary "Active" rail. Everything else is archived —
// kept around for reference but tucked below. buried-paragraph is the
// best-performing creative by a wide margin, so it leads the active set.
const ACTIVE_AD_IDS = new Set<string>([
	"buried-paragraph",
	"ask-anything",
	"shows-before-saves",
	"tell-it-done",
]);

const adRenderers: Record<string, AdRenderers> = {
	"picture-day": {
		"1x1": PictureDay_Square,
		"9x16": PictureDay_Vertical,
		"1.91x1": PictureDay_Horizontal,
	},
	"buried-paragraph": {
		"1x1": BuriedParagraph_Square,
		"9x16": BuriedParagraph_Vertical,
		"1.91x1": BuriedParagraph_Horizontal,
	},
	imessage: {
		"1x1": IMessage_Square,
		"9x16": IMessage_Vertical,
		"1.91x1": IMessage_Horizontal,
	},
	"even-the-flyer": {
		"1x1": EvenTheFlyer_Square,
		"9x16": EvenTheFlyer_Vertical,
		"1.91x1": EvenTheFlyer_Horizontal,
	},
	"inbox-to-calendar": {
		"1x1": InboxToCalendar_Square,
		"9x16": InboxToCalendar_Vertical,
		"1.91x1": InboxToCalendar_Horizontal,
	},
	"three-steps": {
		"1x1": ThreeSteps_Square,
		"9x16": ThreeSteps_Vertical,
		"1.91x1": ThreeSteps_Horizontal,
	},
	"one-email": {
		"1x1": OneEmail_Square,
		"9x16": OneEmail_Vertical,
		"1.91x1": OneEmail_Horizontal,
	},
	"feature-grid": {
		"1x1": FeatureGrid_Square,
		"9x16": FeatureGrid_Vertical,
		"1.91x1": FeatureGrid_Horizontal,
	},
	"masters-degree": {
		"1x1": MastersDegree_Square,
		"9x16": MastersDegree_Vertical,
		"1.91x1": MastersDegree_Horizontal,
	},
	"1247-words": {
		"1x1": Words1247_Square,
		"9x16": Words1247_Vertical,
		"1.91x1": Words1247_Horizontal,
	},
	"statistically-spiritually": {
		"1x1": StatisticallySpiritually_Square,
		"9x16": StatisticallySpiritually_Vertical,
		"1.91x1": StatisticallySpiritually_Horizontal,
	},
	"field-trip-day": {
		"1x1": FieldTripDay_Square,
		"9x16": FieldTripDay_Vertical,
		"1.91x1": FieldTripDay_Horizontal,
	},
	"ask-anything": {
		"1x1": AskAnything_Square,
		"9x16": AskAnything_Vertical,
		"1.91x1": AskAnything_Horizontal,
	},
	"shows-before-saves": {
		"1x1": ShowsBeforeSaves_Square,
		"9x16": ShowsBeforeSaves_Vertical,
		"1.91x1": ShowsBeforeSaves_Horizontal,
	},
	"tell-it-done": {
		"1x1": TellItDone_Square,
		"9x16": TellItDone_Vertical,
		"1.91x1": TellItDone_Horizontal,
	},
};

export function AdsPage() {
	const activeAds = ads.filter((a) => ACTIVE_AD_IDS.has(a.id));
	const archivedAds = ads.filter((a) => !ACTIVE_AD_IDS.has(a.id));
	const [activeId, setActiveId] = useState<string>(
		(activeAds[0] ?? ads[0]).id,
	);
	const [ctaByAdId, setCtaByAdId] = useState<Record<string, StandardCta>>(
		() => Object.fromEntries(ads.map((ad) => [ad.id, getInitialCta(ad)])),
	);
	const activeAd = ads.find((a) => a.id === activeId) ?? ads[0];
	const renderers = adRenderers[activeAd.id];
	const selectedCta = ctaByAdId[activeAd.id] ?? FALLBACK_CTA;
	const activeCopy = { ...activeAd.copy, cta: selectedCta };

	const renderNavButton = (ad: (typeof ads)[number]) => {
		const isActive = ad.id === activeId;
		return (
			<button
				key={ad.id}
				type="button"
				onClick={() => setActiveId(ad.id)}
				className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
					isActive
						? "border-sage/40 bg-sage-light text-sage-dark"
						: "border-transparent bg-transparent text-espresso hover:bg-oat-light"
				}`}
			>
				<span className="text-[11px] font-mono font-semibold uppercase tracking-wider opacity-70">
					{ad.label}
				</span>
				<span className="mt-0.5 text-sm font-medium leading-snug">
					{ad.angle}
				</span>
			</button>
		);
	};

	return (
		<div className="min-h-screen bg-[#F0EDE7]">
			<div className="flex min-h-screen">
				{/* Sidebar */}
				<aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-oat bg-cream px-5 py-8">
					<div>
						<p className="m-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
							Dev only
						</p>
						<h1 className="m-0 mt-1 font-display text-xl font-medium tracking-tight text-espresso">
							Ad creatives
						</h1>
						<p className="m-0 mt-2 text-xs leading-snug text-espresso-50">
							Three formats per ad — square, vertical, horizontal.
						</p>
					</div>
					<nav className="mt-6 flex flex-1 flex-col gap-1 overflow-y-auto">
						<p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-sage">
							Active
						</p>
						{activeAds.map(renderNavButton)}
						{archivedAds.length > 0 && (
							<>
								<p className="mt-5 px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
									Archived
								</p>
								{archivedAds.map(renderNavButton)}
							</>
						)}
					</nav>
					<p className="mt-6 text-[11px] leading-snug text-espresso-50">
						Tip: in DevTools, right-click a framed element → "Capture node screenshot" for an upload-ready PNG.
					</p>
				</aside>

				{/* Detail */}
				<main className="flex-1 overflow-x-auto">
					<div className="mx-auto max-w-[1280px] px-10 py-12">
						<header className="mb-10">
							<p className="m-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage">
								{activeAd.label}
							</p>
							<h2 className="m-0 mt-2 font-display text-3xl font-medium tracking-tight text-espresso">
								{activeAd.angle}
							</h2>
							<div className="mt-4 flex flex-wrap gap-2">
								{FORMATS.map((f) => (
									<a
										key={f.id}
										href={`#${activeAd.id}-${f.id}`}
										className="rounded-full border border-oat bg-cream px-3 py-1.5 text-xs font-medium text-espresso-75 no-underline hover:bg-sage-light hover:text-sage-dark"
									>
										{f.short} · {f.width}×{f.height}
									</a>
								))}
							</div>
							<div className="mt-5 flex flex-wrap items-end gap-x-5 gap-y-3 rounded-xl border border-oat bg-cream px-4 py-3">
								<div className="flex flex-col gap-1.5">
									<label
										htmlFor={`cta-${activeAd.id}`}
										className="text-[10px] font-semibold uppercase tracking-[0.16em] text-espresso-50"
									>
										Screenshot CTA
									</label>
									<select
										id={`cta-${activeAd.id}`}
										value={selectedCta}
										onChange={(event) => {
											const cta = event.target.value as StandardCta;
											setCtaByAdId((current) => ({
												...current,
												[activeAd.id]: cta,
											}));
										}}
										className="min-w-44 rounded-lg border border-oat bg-surface px-3 py-2 text-sm font-medium text-espresso outline-none transition-colors focus:border-sage focus:ring-2 focus:ring-sage/20"
									>
										{STANDARD_CTA_OPTIONS.map((cta) => (
											<option key={cta} value={cta}>
												{cta}
											</option>
										))}
									</select>
								</div>
								<p className="m-0 max-w-md pb-0.5 text-xs leading-snug text-espresso-50">
									Updates the ad copy and all three screenshot formats. Each ad keeps its selection while you browse.
								</p>
							</div>
							<div className="mt-6">
								<CopyBlock copy={activeCopy} />
							</div>
						</header>

						<div className="space-y-16">
							{FORMATS.map((format) => {
								const Renderer = renderers?.[format.id];
								return (
									<section key={format.id}>
										<AdFrame adId={activeAd.id} format={format}>
											<AdCtaProvider label={selectedCta}>
												{Renderer ? <Renderer /> : null}
											</AdCtaProvider>
										</AdFrame>
									</section>
								);
							})}
						</div>

						<footer className="mt-20 text-center text-xs text-espresso-50">
							End of {activeAd.label} variants.
						</footer>
					</div>
				</main>
			</div>
		</div>
	);
}
