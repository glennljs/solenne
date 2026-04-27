import { Mail, MailX } from "lucide-react";
import { SettingsToggle } from "./SettingsToggle";

type EmailNotificationsMasterToggleProps = {
	disabled?: boolean;
	enabled: boolean;
	onChange: (next: boolean) => void;
};

export const EmailNotificationsMasterToggle = ({
	disabled = false,
	enabled,
	onChange,
}: EmailNotificationsMasterToggleProps) => {
	const Icon = enabled ? Mail : MailX;
	return (
		<div
			className={`flex items-center justify-between gap-4 px-5 py-4 transition-colors ${
				enabled ? "bg-sage-light" : "bg-surface"
			}`}
		>
			<div className="flex min-w-0 items-center gap-3">
				<span
					className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
						enabled ? "bg-sage text-white" : "bg-oat text-espresso-50"
					}`}
				>
					<Icon className="h-4 w-4" aria-hidden />
				</span>
				<div className="min-w-0">
					<p className="m-0 text-sm font-medium text-espresso">
						Email delivery
					</p>
					<p className="m-0 text-xs text-espresso-50">
						{enabled
							? "Solenne is sending email to this household"
							: "Paused — no email will be sent"}
					</p>
				</div>
			</div>
			<SettingsToggle
				ariaLabel="Email delivery"
				checked={enabled}
				disabled={disabled}
				onChange={onChange}
			/>
		</div>
	);
};
