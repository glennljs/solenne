import { trackEvent } from "../../../lib/analytics";
import { CopyButton } from "./CopyButton";

type ForwardingAddressCardProps = {
	forwardingAddress: string;
	active: boolean;
};

export const ForwardingAddressCard = ({
	forwardingAddress,
	active,
}: ForwardingAddressCardProps) => (
	<div className="rounded-xl border border-oat bg-surface p-5">
		<div className="mb-3 flex items-center gap-2">
			<span
				aria-hidden="true"
				className={`inline-block h-1.5 w-1.5 rounded-full ${
					active ? "bg-sage" : "bg-stone"
				}`}
			/>
			<span className="text-xs font-medium text-espresso-50">
				{active ? "Forwarding inbox active" : "Forwarding inbox pending"}
			</span>
		</div>
		<div className="flex items-center justify-between gap-3">
			<div className="min-w-0 flex-1">
				<div className="flex items-center gap-2 rounded-lg bg-oat-light px-4 py-2.5">
					<code className="truncate font-mono text-sm text-espresso">
						{forwardingAddress}
					</code>
				</div>
			</div>
			<CopyButton
				text={forwardingAddress}
				onCopy={() =>
					trackEvent("forwarding_address_copied", {
						kind: "address",
						source: "settings",
					})
				}
			/>
		</div>
	</div>
);
