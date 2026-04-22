type BrandMarkProps = {
	className?: string;
};

export const BrandMark = ({ className = "" }: BrandMarkProps) => (
	<img
		src="/brand-mark.svg"
		alt=""
		aria-hidden="true"
		className={`shrink-0 ${className}`}
	/>
);
