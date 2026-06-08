interface LogoProps {
	className?: string;
	size?: "sm" | "md" | "lg" | "nav";
}

const sizes = {
	sm: "text-lg",
	md: "text-xl",
	lg: "text-2xl",
	nav: "text-[1.3rem]",
};

const iconSizes = {
	sm: "h-5 w-5",
	md: "h-6 w-6",
	lg: "h-7 w-7",
	nav: "h-[1.85rem] w-[1.85rem]",
};

export function Logo({ className = "", size = "md" }: LogoProps) {
	return (
		<a
			href="/"
			className={`inline-flex items-center gap-2 no-underline ${className}`}
		>
			<img
				src="/brand-mark.svg"
				alt=""
				aria-hidden="true"
				className={`shrink-0 ${iconSizes[size]}`}
			/>
			<span
				className={`font-display tracking-tight text-espresso ${size === "nav" ? "font-semibold" : "font-medium"} ${sizes[size]}`}
			>
				Solenne
			</span>
		</a>
	);
}
