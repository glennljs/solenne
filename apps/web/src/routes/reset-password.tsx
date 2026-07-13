import { createFileRoute } from "@tanstack/react-router";
import { PasswordResetForm } from "../components/PasswordResetForm";
import { validatePasswordResetSearch } from "../lib/authPasswordReset";

export const Route = createFileRoute("/reset-password")({
	validateSearch: validatePasswordResetSearch,
	component: ResetPasswordPage,
});

function ResetPasswordPage() {
	return <PasswordResetForm searchState={Route.useSearch()} />;
}
