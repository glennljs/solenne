import { Button, Input, Label } from "@solenne/ui";
import type { FormEvent } from "react";
import { settingsInputClass, settingsSmallButtonClass } from "./settingsStyles";

type InviteComposerProps = {
	email: string;
	sending: boolean;
	onEmailChange: (email: string) => void;
	onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
	onCancel: () => void;
};

export const InviteComposer = ({
	email,
	sending,
	onEmailChange,
	onSubmit,
	onCancel,
}: InviteComposerProps) => (
	<form
		onSubmit={(event) => void onSubmit(event)}
		className="mb-4 flex flex-col gap-3"
	>
		<div className="flex flex-col gap-1">
			<Label htmlFor="settings-household-invite-email">
				Partner&apos;s email
			</Label>
			<Input
				id="settings-household-invite-email"
				type="email"
				required
				value={email}
				onChange={(event) => onEmailChange(event.target.value)}
				placeholder="partner@example.com"
				className={settingsInputClass}
			/>
		</div>
		<div className="flex items-center justify-end gap-2">
			<Button
				onClick={onCancel}
				className={settingsSmallButtonClass}
				size="sm"
				variant="ghost"
			>
				Cancel
			</Button>
			<Button
				type="submit"
				disabled={sending}
				className={settingsSmallButtonClass}
				size="sm"
			>
				{sending ? "Sending..." : "Send invite"}
			</Button>
		</div>
	</form>
);
