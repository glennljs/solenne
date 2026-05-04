const getErrorMessage = (error: unknown) =>
	error instanceof Error ? error.message : String(error ?? "");

export const getSignInErrorMessage = (error: unknown) => {
	const rawMessage = getErrorMessage(error);

	if (
		rawMessage.includes("Too many failed sign in attempts") ||
		rawMessage.includes("TooManyFailedAttempts")
	) {
		return "Too many attempts. Please wait a few minutes and try again.";
	}

	if (
		rawMessage.includes("Invalid credentials") ||
		rawMessage.includes("InvalidAccountId") ||
		rawMessage.includes("InvalidSecret") ||
		rawMessage.includes("Cannot read properties of null") ||
		rawMessage.includes("Account unavailable")
	) {
		return "Incorrect email or password.";
	}

	return "We couldn't sign you in right now. Please try again.";
};

export const getSignUpErrorMessage = (error: unknown) => {
	const rawMessage = getErrorMessage(error);

	if (
		rawMessage.includes("Account already exists") ||
		(rawMessage.startsWith("Account ") &&
			rawMessage.endsWith(" already exists"))
	) {
		return "An account with this email already exists. Sign in instead.";
	}

	if (rawMessage.includes("Email already uses Google or SSO sign-in")) {
		return "This email is already registered with Google or SSO. Use that sign-in method instead.";
	}

	if (rawMessage.includes("Invalid password")) {
		return "Use a password with at least 8 characters.";
	}

	if (rawMessage.includes("Cannot read properties of null")) {
		return "We couldn't create your account right now. Please try again.";
	}

	return "We couldn't create your account right now. Please try again.";
};
