import { AccountDangerZone } from "./AccountDangerZone";
import { AccountProfileSection } from "./AccountProfileSection";
import { PasswordSecuritySection } from "./PasswordSecuritySection";

export const AccountSettingsSection = () => (
	<div className="space-y-6">
		<AccountProfileSection />
		<PasswordSecuritySection />
		<AccountDangerZone />
	</div>
);
