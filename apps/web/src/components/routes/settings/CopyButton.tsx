import { Button } from "@solenne/ui";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { settingsCopyButtonClass } from "./settingsStyles";

type CopyButtonProps = {
	text: string;
};

export const CopyButton = ({ text }: CopyButtonProps) => {
	const [copied, setCopied] = useState(false);

	const handleCopy = () => {
		navigator.clipboard.writeText(text).catch(() => {});
		setCopied(true);
		window.setTimeout(() => setCopied(false), 2000);
	};

	return (
		<Button
			onClick={handleCopy}
			className={settingsCopyButtonClass}
			size="sm"
			variant="muted"
		>
			{copied ? (
				<Check className="h-3 w-3 text-sage" />
			) : (
				<Copy className="h-3 w-3" />
			)}
			{copied ? "Copied" : "Copy"}
		</Button>
	);
};
