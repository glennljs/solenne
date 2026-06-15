/**
 * Custom brand glyphs for the /v2 ("Sol agent") landing page. Generic icons
 * come from lucide-react; these two are Solenne's own artwork.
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
