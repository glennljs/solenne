const DEFAULT_GMAIL_OAUTH_REDIRECT_PATH = "/dashboard?gmail=connected";

export function normalizeOauthRedirectPath(
	redirectTo: string | undefined,
	siteUrl: string,
): string | undefined {
	if (!redirectTo) {
		return undefined;
	}

	const appUrl = new URL(siteUrl);

	try {
		const candidate = redirectTo.startsWith("/")
			? new URL(redirectTo, appUrl)
			: new URL(redirectTo);

		if (candidate.origin !== appUrl.origin) {
			return undefined;
		}

		return `${candidate.pathname}${candidate.search}${candidate.hash}`;
	} catch {
		return undefined;
	}
}

export function resolveOauthRedirectUrl(
	redirectTo: string | undefined,
	siteUrl: string,
): string {
	const redirectPath =
		normalizeOauthRedirectPath(redirectTo, siteUrl) ??
		DEFAULT_GMAIL_OAUTH_REDIRECT_PATH;

	return new URL(redirectPath, siteUrl).toString();
}
