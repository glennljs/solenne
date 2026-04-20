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
		<header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
			<div>
				<h3 className="m-0 font-display text-base font-medium text-espresso">
					{title}
				</h3>
				{description ? (
					<p className="m-0 mt-1 text-sm text-espresso-50">{description}</p>
				) : null}
			</div>
			{action ? <div className="shrink-0">{action}</div> : null}
		</header>
		{children}
	</section>
);
