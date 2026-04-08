import { createFileRoute } from "@tanstack/react-router";
import {
	PasswordAuthForm,
	type PasswordAuthFormConfig,
} from "../components/PasswordAuthForm";
import { getSignUpErrorMessage } from "../lib/authErrors";
import { validateAuthRedirectSearch } from "../lib/authRedirectState";

export const Route = createFileRoute("/sign-up")({
	validateSearch: validateAuthRedirectSearch,
	component: SignUpPage,
});

const signUpFormConfig = {
	title: "Create an account",
	submitLabel: "Create account",
	submittingLabel: "Creating account…",
	alternatePrompt: "Already have an account?",
	alternateActionLabel: "Sign in",
	alternateActionTo: "/sign-in",
	flow: "signUp",
	defaultTo: "/onboarding",
	successEvent: "user_signed_up",
	getErrorMessage: getSignUpErrorMessage,
	failureLogMessage: "Sign up failed",
} satisfies PasswordAuthFormConfig;

function SignUpPage() {
	return (
		<PasswordAuthForm
			config={signUpFormConfig}
			searchState={Route.useSearch()}
		/>
	);
}
