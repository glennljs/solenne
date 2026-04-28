import type { ReactNode } from "react";

type SettingsSectionProps = {
	title: string;
	description?: string;
	action?: ReactNode;
	children: ReactNode;
};

export const SettingsSection = ({
	title,
	description,
	action,
	children,
}: SettingsSectionProps) => (
	<section>
		<header className="mb-3 flex flex-col gap-2 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
			<div className="min-w-0">
				<h3 className="m-0 font-display text-sm font-medium text-espresso sm:text-base">
					{title}
				</h3>
				{description ? (
					<p className="m-0 mt-0.5 text-xs leading-snug text-espresso-50 sm:mt-1 sm:text-sm sm:leading-normal">
						{description}
					</p>
				) : null}
			</div>
			{action ? <div className="shrink-0">{action}</div> : null}
		</header>
		{children}
	</section>
);
