import type { ReactNode } from "react";

type SettingsRowProps = {
	title: string;
	description?: ReactNode;
	action?: ReactNode;
};

export const SettingsRow = ({
	title,
	description,
	action,
}: SettingsRowProps) => (
	<div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:gap-4 sm:px-5 sm:py-4">
		<div className="min-w-0">
			<p className="m-0 text-sm font-medium text-espresso">{title}</p>
			{description ? (
				<p className="m-0 mt-0.5 text-xs leading-snug text-espresso-50 sm:text-sm sm:leading-normal">
					{description}
				</p>
			) : null}
		</div>
		{action ? <div className="shrink-0 whitespace-nowrap">{action}</div> : null}
	</div>
);
