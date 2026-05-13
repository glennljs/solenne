import type { ReactNode } from "react";

type PasswordAuthIntroProps = {
	pillLabel: string;
	heading: ReactNode;
	subtitle: string;
};

export const PasswordAuthIntro = ({
	pillLabel,
	heading,
	subtitle,
}: PasswordAuthIntroProps) => (
	<div className="text-center mb-8">
		<span className="inline-flex items-center gap-1.5 px-3 py-1 bg-sage-light text-sage-dark text-xs font-medium rounded-full mb-5">
			<span className="w-1.5 h-1.5 bg-sage rounded-full" />
			{pillLabel}
		</span>
		<h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-espresso leading-[1.15] m-0">
			{heading}
		</h1>
		<p className="text-sm md:text-base text-espresso-50 mt-3 m-0">{subtitle}</p>
	</div>
);
