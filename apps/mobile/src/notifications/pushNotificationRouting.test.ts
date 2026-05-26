import { parsePushNotificationRoute } from "./pushNotificationRouting";

describe("parsePushNotificationRoute", () => {
	it("accepts inbox item targets and adds the push event id", () => {
		expect(
			parsePushNotificationRoute({
				path: "/inbox?itemId=items%3Aassigned",
				notificationEventId: "notificationEvents:event",
			}),
		).toEqual({
			pathname: "/inbox",
			params: {
				itemId: "items:assigned",
				pushEventId: "notificationEvents:event",
			},
		});
	});

	it("accepts email list and email detail targets", () => {
		expect(parsePushNotificationRoute({ path: "/emails" })).toEqual({
			pathname: "/emails",
		});
		expect(
			parsePushNotificationRoute({
				path: "/emails/messages%3Areceipt?from=inbox",
			}),
		).toEqual({
			pathname: "/emails/[messageId]",
			params: {
				messageId: "messages:receipt",
				from: "inbox",
			},
		});
	});

	it("preserves existing settings and calendar targets", () => {
		expect(parsePushNotificationRoute({ path: "/settings" })).toEqual({
			pathname: "/settings",
		});
		expect(
			parsePushNotificationRoute({ path: "/settings/notifications" }),
		).toEqual({ pathname: "/settings/notifications" });
		expect(parsePushNotificationRoute({ path: "/settings/household" })).toEqual(
			{ pathname: "/settings/household" },
		);
		expect(parsePushNotificationRoute({ path: "/calendar" })).toEqual({
			pathname: "/calendar",
		});
	});

	it("rejects absolute, unknown, and malformed paths", () => {
		expect(
			parsePushNotificationRoute({ path: "https://app.solenne.life/inbox" }),
		).toBeNull();
		expect(parsePushNotificationRoute({ path: "solenne://inbox" })).toBeNull();
		expect(
			parsePushNotificationRoute({ path: "//app.solenne.life/inbox" }),
		).toBeNull();
		expect(parsePushNotificationRoute({ path: "/unknown" })).toBeNull();
		expect(
			parsePushNotificationRoute({ path: "/emails?from=inbox" }),
		).toBeNull();
		expect(
			parsePushNotificationRoute({ path: "/emails/messages%3Aone?from=push" }),
		).toBeNull();
		expect(
			parsePushNotificationRoute({
				path: "/inbox?itemId=items%3Aone&extra=true",
			}),
		).toBeNull();
		expect(parsePushNotificationRoute({ path: "/inbox?itemId=" })).toBeNull();
	});
});
