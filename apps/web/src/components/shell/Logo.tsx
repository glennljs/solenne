import { Link } from "@tanstack/react-router";
import { BrandMark } from "../BrandMark";

type LogoProps = {
	className?: string;
	size?: "sm" | "md" | "lg";
};

const sizes = {
	sm: "text-lg",
	md: "text-xl",
	lg: "text-2xl",
};

const iconSizes = {
	sm: "h-5 w-5",
	md: "h-6 w-6",
	lg: "h-7 w-7",
};

export const Logo = ({ className = "", size = "md" }: LogoProps) => (
	<Link
		to="/inbox"
		preload="intent"
		className={`inline-flex items-center gap-2 no-underline ${className}`}
	>
		<BrandMark className={iconSizes[size]} />
		<span
			className={`font-display font-medium tracking-tight text-espresso ${sizes[size]}`}
		>
			Solenne
		</span>
	</Link>
);
