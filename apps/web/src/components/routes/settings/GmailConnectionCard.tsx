import { Button } from "@solenne/ui";
import { ExternalLink, Mail } from "lucide-react";
import { settingsPrimaryButtonClass } from "./settingsStyles";

type GmailConnectionCardProps = {
	connected: boolean;
	onOpenSetup: () => void | Promise<void>;
};

export const GmailConnectionCard = ({
	connected,
	onOpenSetup,
}: GmailConnectionCardProps) => (
	<div className="rounded-xl border border-oat bg-surface p-5">
		<div className="flex items-center justify-between gap-4">
			<div className="flex items-center gap-3">
				<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-oat-light">
					<Mail className="h-5 w-5 text-espresso-50" />
				</div>
				<div>
					<p className="m-0 text-sm font-medium text-espresso">
						{connected
							? "Forwarding inbox connected"
							: "No Gmail account connected"}
					</p>
					<p className="m-0 text-xs text-espresso-50">
						We'll only read emails - never send or modify.
					</p>
				</div>
			</div>
			<Button
				onClick={() => void onOpenSetup()}
				className={settingsPrimaryButtonClass}
			>
				<ExternalLink className="h-3.5 w-3.5" />
				Connect Gmail
			</Button>
		</div>
	</div>
);
