import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";


export const gmailOAuthCallback = httpAction(async (ctx, request) => {
	const url = new URL(request.url);
	const code = url.searchParams.get("code");
	const state = url.searchParams.get("state");
	const error = url.searchParams.get("error");
	const fallbackUrl = `${process.env.SITE_URL ?? ""}/dashboard?gmail=error`;
	if (error) {
		return Response.redirect(
			`${fallbackUrl}&reason=${encodeURIComponent(error)}`,
			302,
		);
	}
	if (!code || !state) {
		return Response.redirect(
			`${fallbackUrl}&reason=${encodeURIComponent("missing_code_or_state")}`,
			302,
		);
	}
	try {
		const result = await ctx.runAction(
			internal.gmail_actions.completeOAuthCallback,
			{
				code,
				state,
			},
		);
		return Response.redirect(result.redirectUrl, 302);
	} catch (caught) {
		const reason =
			caught instanceof Error ? caught.message : "gmail_connection_failed";
		return Response.redirect(
			`${fallbackUrl}&reason=${encodeURIComponent(reason)}`,
			302,
		);
	}
});

export const gmailPubSubWebhook = httpAction(async (ctx, request) => {
	const body = await request.text();
	await ctx.runAction(internal.gmail_actions.handlePubSubPush, {
		authorizationHeader: request.headers.get("authorization") ?? undefined,
		body,
	});
	return new Response(null, { status: 204 });
});
