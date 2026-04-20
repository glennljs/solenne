import { AccountDangerZone } from "./AccountDangerZone";
import { AccountProfileSection } from "./AccountProfileSection";

export const AccountSettingsSection = () => (
	<div className="space-y-6">
		<AccountProfileSection />
		<AccountDangerZone />
	</div>
);
