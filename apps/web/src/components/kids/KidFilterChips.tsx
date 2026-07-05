import type { Id } from "@convex/_generated/dataModel";

import { kidFirstName, useKidTags } from "@/lib/kidTags";

export type KidFilterValue = "all" | Id<"kids">;

type KidFilterChipsProps = {
	value: KidFilterValue;
	onChange: (value: KidFilterValue) => void;
	ariaLabel: string;
};

// Horizontal All / per-kid filter row shown above the calendar and inbox
// lists in multi-kid households. Client-side filtering only (v1).
export const KidFilterChips = ({
	value,
	onChange,
	ariaLabel,
}: KidFilterChipsProps) => {
	const { kids, multiKid } = useKidTags();
	if (!multiKid) return null;

	return (
		<fieldset
			aria-label={ariaLabel}
			className="m-0 flex flex-wrap items-center gap-1.5 border-none p-0"
		>
			<button
				type="button"
				aria-pressed={value === "all"}
				onClick={() => onChange("all")}
				className={`cursor-pointer rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
					value === "all"
						? "bg-sage text-white"
						: "bg-oat-light text-espresso-50 hover:text-espresso"
				}`}
			>
				All
			</button>
			{kids.map((kid) => {
				const selected = value === kid._id;
				return (
					<button
						key={kid._id}
						type="button"
						aria-pressed={selected}
						onClick={() => onChange(kid._id)}
						className={`flex cursor-pointer items-center gap-1.5 rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
							selected ? "" : "bg-oat-light hover:text-espresso"
						}`}
						style={
							selected
								? {
										backgroundColor: `color-mix(in srgb, ${kid.colorHex} 18%, white)`,
										color: `color-mix(in srgb, ${kid.colorHex} 74%, black)`,
									}
								: undefined
						}
					>
						<span
							aria-hidden="true"
							className="h-1.5 w-1.5 rounded-full"
							style={{ backgroundColor: kid.colorHex }}
						/>
						<span className={selected ? "" : "text-espresso-50"}>
							{kidFirstName(kid.name)}
						</span>
					</button>
				);
			})}
		</fieldset>
	);
};
