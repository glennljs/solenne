import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { gmailOAuthCallback, gmailPubSubWebhook } from "./gmail_http";

const http = httpRouter();

auth.addHttpRoutes(http);
http.route({
	path: "/oauth/google/gmail/callback",
	method: "GET",
	handler: gmailOAuthCallback,
});
http.route({
	path: "/webhooks/gmail/pubsub",
	method: "POST",
	handler: gmailPubSubWebhook,
});

export default http;
