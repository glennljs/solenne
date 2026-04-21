import { createFileRoute } from "@tanstack/react-router";
import {
	PasswordAuthForm,
	type PasswordAuthFormConfig,
} from "../components/PasswordAuthForm";
import { getSignInErrorMessage } from "../lib/authErrors";
import { validateAuthRedirectSearch } from "../lib/authRedirectState";

export const Route = createFileRoute("/sign-in")({
	validateSearch: validateAuthRedirectSearch,
	component: SignInPage,
});

const signInFormConfig = {
	title: "Sign in",
	submitLabel: "Sign in",
	submittingLabel: "Signing in…",
	alternatePrompt: "New here?",
	alternateActionLabel: "Create an account",
	alternateActionTo: "/sign-up",
	flow: "signIn",
	defaultTo: "/inbox",
	successEvent: "user_signed_in",
	getErrorMessage: getSignInErrorMessage,
	failureLogMessage: "Sign in failed",
} satisfies PasswordAuthFormConfig;

function SignInPage() {
	return (
		<PasswordAuthForm
			config={signInFormConfig}
			searchState={Route.useSearch()}
		/>
	);
}
