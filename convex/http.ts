import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { resendInboundWebhook } from "./resend_http";
import { revenueCatWebhook } from "./revenuecat_http";

const http = httpRouter();

auth.addHttpRoutes(http);
http.route({
	path: "/webhooks/resend/inbound",
	method: "POST",
	handler: resendInboundWebhook,
});
http.route({
	path: "/webhooks/revenuecat",
	method: "POST",
	handler: revenueCatWebhook,
});

export default http;
