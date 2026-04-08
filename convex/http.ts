import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { resendInboundWebhook } from "./resend_http";

const http = httpRouter();

auth.addHttpRoutes(http);
http.route({
	path: "/webhooks/resend/inbound",
	method: "POST",
	handler: resendInboundWebhook,
});

export default http;
