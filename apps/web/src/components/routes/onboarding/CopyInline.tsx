import { Check, Copy } from "lucide-react";
import { useState } from "react";

type CopyInlineProps = {
	text: string;
};

export const CopyInline = ({ text }: CopyInlineProps) => {
	const [copied, setCopied] = useState(false);

	const handleCopy = () => {
		navigator.clipboard.writeText(text).catch(() => {});
		setCopied(true);
		window.setTimeout(() => setCopied(false), 2000);
	};

	return (
		<button
			type="button"
			onClick={handleCopy}
			className="inline-flex cursor-pointer items-center gap-1 rounded-md border-none bg-oat-light px-2 py-1 text-xs font-medium text-espresso-50 transition-colors hover:bg-oat"
		>
			{copied ? (
				<Check className="h-3 w-3 text-sage" />
			) : (
				<Copy className="h-3 w-3" />
			)}
			{copied ? "Copied" : "Copy"}
		</button>
	);
};
