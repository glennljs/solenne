import { MailCheck } from "lucide-react";

type PasswordAuthMessagesProps = {
	error: string | null;
	info: string | null;
	canResend: boolean;
	onResendVerification: () => void;
};

export const PasswordAuthMessages = ({
	error,
	info,
	canResend,
	onResendVerification,
}: PasswordAuthMessagesProps) => (
	<>
		{error ? (
			<p
				aria-live="polite"
				className="rounded-xl border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_20%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_8%,white)] px-4 py-3 text-sm text-[var(--ui-color-type-deadline)]"
			>
				{error}
			</p>
		) : null}

		{info ? (
			<div className="rounded-xl border border-sage-light bg-sage-light/40 px-4 py-3 text-sm text-espresso">
				<div className="flex items-start gap-2">
					<MailCheck
						className="mt-0.5 h-4 w-4 shrink-0 text-sage"
						aria-hidden
					/>
					<p aria-live="polite" className="m-0 leading-6">
						{info}
					</p>
				</div>
				<p className="m-0 mt-2 pl-6 text-xs text-espresso-50">
					Didn't get it?{" "}
					<button
						type="button"
						onClick={onResendVerification}
						disabled={!canResend}
						className="font-medium text-espresso underline decoration-sage-light underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Resend email
					</button>
				</p>
			</div>
		) : null}
	</>
);
