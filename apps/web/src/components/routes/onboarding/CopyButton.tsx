import { Check, Copy } from "lucide-react";
import { useState } from "react";

type CopyButtonProps = {
	onCopy?: () => void;
	text: string;
};

export const CopyButton = ({ onCopy, text }: CopyButtonProps) => {
	const [copied, setCopied] = useState(false);

	const handleCopy = () => {
		navigator.clipboard
			.writeText(text)
			.then(() => {
				onCopy?.();
				setCopied(true);
				window.setTimeout(() => setCopied(false), 2000);
			})
			.catch(() => {});
	};

	return (
		<button
			type="button"
			onClick={handleCopy}
			className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-none px-3 py-2 text-sm font-medium transition-all ${
				copied
					? "bg-sage text-white"
					: "bg-sage-light text-sage-dark hover:bg-sage hover:text-white"
			}`}
		>
			{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
			{copied ? "Copied!" : "Copy address"}
		</button>
	);
};
