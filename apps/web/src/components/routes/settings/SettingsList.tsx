import type { ReactNode } from "react";

type SettingsListProps = {
	children: ReactNode;
};

export const SettingsList = ({ children }: SettingsListProps) => (
	<div className="divide-y divide-oat rounded-xl border border-oat bg-surface">
		{children}
	</div>
);
