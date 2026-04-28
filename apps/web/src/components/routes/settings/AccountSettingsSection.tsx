import { AccountDangerZone } from "./AccountDangerZone";
import { AccountProfileSection } from "./AccountProfileSection";
import { ProductTourSection } from "./ProductTourSection";

export const AccountSettingsSection = () => (
	<div className="space-y-6">
		<AccountProfileSection />
		<ProductTourSection />
		<AccountDangerZone />
	</div>
);
