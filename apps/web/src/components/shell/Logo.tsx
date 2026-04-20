import { Link } from "@tanstack/react-router";

type LogoProps = {
	className?: string;
	size?: "sm" | "md" | "lg";
};

const sizes = {
	sm: "text-lg",
	md: "text-xl",
	lg: "text-2xl",
};

export const Logo = ({ className = "", size = "md" }: LogoProps) => (
	<Link
		to="/inbox"
		className={`inline-flex items-center gap-2 no-underline ${className}`}
	>
		<svg
			aria-hidden="true"
			viewBox="0 0 28 28"
			fill="none"
			className={
				size === "sm" ? "h-5 w-5" : size === "md" ? "h-6 w-6" : "h-7 w-7"
			}
		>
			<path
				d="M14 3C8 3 4 8 4 14c0 4 2 7 5 9 1-3 3-6 5-8 2 2 4 5 5 8 3-2 5-5 5-9 0-6-4-11-10-11z"
				fill="currentColor"
				className="text-sage"
			/>
			<path
				d="M14 12v12"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeLinecap="round"
				className="text-sage-dark"
			/>
		</svg>
		<span
			className={`font-display font-medium tracking-tight text-espresso ${sizes[size]}`}
		>
			Solenne
		</span>
	</Link>
);
