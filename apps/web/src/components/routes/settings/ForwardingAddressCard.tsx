import { CopyButton } from "./CopyButton";

type ForwardingAddressCardProps = {
	forwardingAddress: string;
};

export const ForwardingAddressCard = ({
	forwardingAddress,
}: ForwardingAddressCardProps) => (
	<div className="rounded-xl border border-oat bg-surface p-5">
		<div className="flex items-center justify-between gap-3">
			<div className="min-w-0 flex-1">
				<div className="flex items-center gap-2 rounded-lg bg-oat-light px-4 py-2.5">
					<code className="truncate font-mono text-sm text-espresso">
						{forwardingAddress}
					</code>
				</div>
			</div>
			<CopyButton text={forwardingAddress} />
		</div>
		<p className="m-0 mt-3 text-xs text-espresso-50">
			Tip: Set up auto-forwarding in Gmail to send all school emails here
			automatically.
		</p>
	</div>
);
