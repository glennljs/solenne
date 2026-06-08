/**
 * Inline SVG icons for the /v2 ("Ask agent") landing page. These mirror the
 * exact artwork from the original single-file prototype so the design matches
 * pixel-for-pixel; they intentionally do not reuse lucide-react (whose paths
 * differ slightly) for the brand marks and demo glyphs.
 */
import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/** Solenne sunburst mark — 12 rays + double core. Nav, avatar, footer. */
export function BrandMark(props: IconProps) {
	return (
		<svg viewBox="0 0 128 128" aria-hidden="true" {...props}>
			<g transform="translate(64 64)" stroke="#3F5A42">
				{Array.from({ length: 12 }, (_, i) => (
					<line
						key={i}
						y1="-50"
						y2="-32"
						strokeWidth="3.5"
						strokeLinecap="round"
						transform={`rotate(${i * 30})`}
					/>
				))}
				<circle r="20" fill="#3F5A42" stroke="none" />
				<circle r="14" fill="#E6CCA8" stroke="none" />
			</g>
		</svg>
	);
}

/** Spinning thinking mark — 8 heavier rays + solid core. */
export function ThinkingMark(props: IconProps) {
	return (
		<svg viewBox="0 0 128 128" aria-hidden="true" {...props}>
			<g transform="translate(64 64)" stroke="#3F5A42">
				{Array.from({ length: 8 }, (_, i) => (
					<line
						key={i}
						y1="-50"
						y2="-32"
						strokeWidth="4.5"
						strokeLinecap="round"
						transform={`rotate(${i * 45})`}
					/>
				))}
				<circle r="18" fill="#3F5A42" stroke="none" />
			</g>
		</svg>
	);
}

export function IconSparkle(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2.4}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
		</svg>
	);
}

export function IconArrow(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2.2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M5 12h14M13 6l6 6-6 6" />
		</svg>
	);
}

export function IconLock(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<rect x="5" y="11" width="14" height="9" rx="2" />
			<path d="M8 11V8a4 4 0 0 1 8 0v3" />
		</svg>
	);
}

/** Check used for applied chip, feature ticks, mail divider, confirm. */
export function IconCheck(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={3}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M5 13l4 4L19 7" />
		</svg>
	);
}

export function IconPlus(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M12 5v14M5 12h14" />
		</svg>
	);
}

export function IconEdit(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
		</svg>
	);
}

export function IconX(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2.2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M6 6l12 12M18 6 6 18" />
		</svg>
	);
}

export function IconSend(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z" />
		</svg>
	);
}

export function IconReplay(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
			<path d="M3 3v5h5" />
		</svg>
	);
}

/** Question-mark glyph for the "Ask" panel tag. */
export function IconAsk(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M9.1 9a3 3 0 1 1 4 2.8c-.8.3-1.6 1-1.6 2.2" />
			<circle cx="11.5" cy="18" r="0.6" fill="currentColor" stroke="none" />
		</svg>
	);
}

/** Paper-plane glyph for the "Tell" panel tag. */
export function IconTell(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M3 11l18-8-8 18-2-7-8-3Z" />
		</svg>
	);
}

/** Forward (reply-all style) arrows for the email card. */
export function IconForward(props: IconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			<path d="M3 7h13l-3-3M3 7l3 3M21 17H8l3 3M21 17l-3-3" />
		</svg>
	);
}

/* ---- iOS status bar glyphs ---- */
export function IconSignal(props: IconProps) {
	return (
		<svg className="g-signal" viewBox="0 0 20 14" aria-hidden="true" {...props}>
			<rect x="0" y="9" width="3" height="5" rx="1" />
			<rect x="5" y="6" width="3" height="8" rx="1" />
			<rect x="10" y="3" width="3" height="11" rx="1" />
			<rect x="15" y="0" width="3" height="14" rx="1" />
		</svg>
	);
}

export function IconWifi(props: IconProps) {
	return (
		<svg className="g-wifi" viewBox="0 0 18 14" aria-hidden="true" {...props}>
			<path d="M9 3.1A10.4 10.4 0 0 1 15.6 5.4l1.4-1.5A12.4 12.4 0 0 0 9 1 12.4 12.4 0 0 0 1 3.9l1.4 1.5A10.4 10.4 0 0 1 9 3.1Zm0 4.05a6.4 6.4 0 0 1 4.05 1.45l1.45-1.5A8.4 8.4 0 0 0 9 5.2a8.4 8.4 0 0 0-5.5 1.9l1.45 1.5A6.4 6.4 0 0 1 9 7.15Zm0 4.05 2-2.1A2.85 2.85 0 0 0 9 8.45a2.85 2.85 0 0 0-2 .7Z" />
		</svg>
	);
}

export function IconBattery(props: IconProps) {
	return (
		<svg className="g-batt" viewBox="0 0 26 14" aria-hidden="true" {...props}>
			<rect
				x="0.6"
				y="0.6"
				width="21"
				height="12.8"
				rx="3"
				fill="none"
				stroke="currentColor"
				strokeOpacity="0.4"
				strokeWidth="1.1"
			/>
			<rect x="2.2" y="2.2" width="15" height="9.6" rx="1.6" />
			<path d="M23.2 4.6c1.3.25 1.3 4.55 0 4.8Z" />
		</svg>
	);
}
