import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

type ForwardingStepLayoutProps = {
	onBack: () => void;
	icon: ReactNode;
	title: string;
	subtitle: string;
	children: ReactNode;
};

export const ForwardingStepLayout = ({
	onBack,
	icon,
	title,
	subtitle,
	children,
}: ForwardingStepLayoutProps) => (
	<div className="animate-fade-in mx-auto max-w-xl">
		<button
			type="button"
			onClick={onBack}
			className="mb-6 inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent text-sm text-espresso-50 transition-colors hover:text-espresso"
		>
			<ArrowLeft className="h-4 w-4" />
			Back to options
		</button>

		<div className="mb-6 flex items-center gap-3">
			<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-light">
				{icon}
			</div>
			<div>
				<h1 className="m-0 font-display text-xl font-medium text-espresso md:text-2xl">
					{title}
				</h1>
				<p className="m-0 text-sm text-espresso-50">{subtitle}</p>
			</div>
		</div>

		{children}
	</div>
);
