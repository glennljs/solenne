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
	<div className="flex items-center justify-between gap-4 px-5 py-4">
		<div className="min-w-0">
			<p className="m-0 text-sm font-medium text-espresso">{title}</p>
			{description ? (
				<p className="m-0 text-sm text-espresso-50">{description}</p>
			) : null}
		</div>
		{action ? <div className="shrink-0">{action}</div> : null}
	</div>
);
