import { type KidTag, kidFirstName } from "@/lib/kidTags";

type KidTagChipProps = {
	kid: KidTag;
	onClick?: () => void;
	title?: string;
};

export const KidTagChip = ({ kid, onClick, title }: KidTagChipProps) => {
	const style = {
		backgroundColor: `color-mix(in srgb, ${kid.colorHex} 14%, white)`,
		color: `color-mix(in srgb, ${kid.colorHex} 78%, black)`,
	};
	const body = (
		<>
			<span
				aria-hidden="true"
				className="h-1.5 w-1.5 shrink-0 rounded-full"
				style={{ backgroundColor: kid.colorHex }}
			/>
			<span className="truncate">{kidFirstName(kid.name)}</span>
		</>
	);
	const sharedClass =
		"inline-flex max-w-28 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium";

	if (onClick) {
		return (
			<button
				type="button"
				onClick={(event) => {
					event.stopPropagation();
					onClick();
				}}
				title={title ?? `Kid: ${kid.name}. Click to change.`}
				className={`${sharedClass} cursor-pointer border-none transition-opacity hover:opacity-80`}
				style={style}
			>
				{body}
			</button>
		);
	}

	return (
		<span
			title={title ?? `Kid: ${kid.name}`}
			className={sharedClass}
			style={style}
		>
			{body}
		</span>
	);
};
