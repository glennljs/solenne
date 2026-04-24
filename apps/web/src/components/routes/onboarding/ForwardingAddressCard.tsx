import { trackEvent } from "../../../lib/analytics";
import { CopyButton } from "./CopyButton";

type ForwardingAddressCardProps = {
	address: string;
	source: "onboarding_advanced" | "onboarding_simple" | "settings";
};

export const ForwardingAddressCard = ({
	address,
	source,
}: ForwardingAddressCardProps) => (
	<>
		<p className="mb-3 text-xs font-medium uppercase tracking-wider text-espresso-50">
			Your forwarding address
		</p>
		<div className="flex items-center gap-3 rounded-lg bg-oat-light px-4 py-3">
			<code className="min-w-0 flex-1 break-all font-mono text-sm text-espresso">
				{address}
			</code>
			<CopyButton
				text={address}
				onCopy={() =>
					trackEvent("forwarding_address_copied", {
						kind: "address",
						source,
					})
				}
			/>
		</div>
	</>
);
