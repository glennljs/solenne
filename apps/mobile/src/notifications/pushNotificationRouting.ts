type PushRouteParams = Record<string, string>;

export type PushNotificationRoute = {
	pathname:
		| "/calendar"
		| "/emails"
		| "/emails/[messageId]"
		| "/inbox"
		| "/settings"
		| "/settings/household"
		| "/settings/notifications";
	params?: PushRouteParams;
};

type PushNotificationData = {
	path?: unknown;
	notificationEventId?: unknown;
};

const getSingleParam = (
	params: URLSearchParams,
	key: string,
): string | null => {
	const values = params.getAll(key);
	if (values.length !== 1) return null;
	const value = values[0]?.trim();
	return value ? value : null;
};

const hasOnlyParams = (params: URLSearchParams, allowedKeys: string[]) => {
	const allowed = new Set(allowedKeys);
	for (const key of params.keys()) {
		if (!allowed.has(key)) return false;
	}
	return true;
};

const withPushEventId = (
	params: PushRouteParams | undefined,
	notificationEventId: unknown,
) => {
	if (typeof notificationEventId !== "string" || !notificationEventId.trim()) {
		return params;
	}
	return params
		? { ...params, pushEventId: notificationEventId.trim() }
		: { pushEventId: notificationEventId.trim() };
};

const buildRoute = (
	pathname: PushNotificationRoute["pathname"],
	params: PushRouteParams | undefined,
	notificationEventId: unknown,
): PushNotificationRoute => {
	const routeParams = withPushEventId(params, notificationEventId);
	return routeParams ? { pathname, params: routeParams } : { pathname };
};

const parseRelativePath = (path: unknown) => {
	if (typeof path !== "string") return null;
	if (!path.startsWith("/") || path.startsWith("//") || path.includes("://")) {
		return null;
	}
	try {
		return new URL(path, "https://solenne.local");
	} catch {
		return null;
	}
};

const decodeSegment = (value: string) => {
	try {
		return decodeURIComponent(value);
	} catch {
		return null;
	}
};

export const parsePushNotificationRoute = (
	data: PushNotificationData | null | undefined,
): PushNotificationRoute | null => {
	const url = parseRelativePath(data?.path);
	if (!url || url.hash) return null;
	const notificationEventId = data?.notificationEventId;
	const params = url.searchParams;

	if (url.pathname === "/inbox") {
		if (!hasOnlyParams(params, ["itemId"])) return null;
		const itemId = params.has("itemId")
			? getSingleParam(params, "itemId")
			: null;
		if (params.has("itemId") && !itemId) return null;
		const decodedItemId = itemId ? decodeSegment(itemId) : null;
		if (itemId && !decodedItemId) return null;
		return buildRoute(
			"/inbox",
			decodedItemId ? { itemId: decodedItemId } : undefined,
			notificationEventId,
		);
	}

	if (url.pathname === "/calendar") {
		if (!hasOnlyParams(params, [])) return null;
		return buildRoute("/calendar", undefined, notificationEventId);
	}

	if (url.pathname === "/emails") {
		if (!hasOnlyParams(params, [])) return null;
		return buildRoute("/emails", undefined, notificationEventId);
	}

	const emailMatch = /^\/emails\/([^/]+)$/.exec(url.pathname);
	if (emailMatch) {
		if (!hasOnlyParams(params, ["from"])) return null;
		const messageId = decodeSegment(emailMatch[1]);
		if (!messageId) return null;
		const from = params.has("from") ? getSingleParam(params, "from") : null;
		if (params.has("from") && from !== "inbox" && from !== "emails") {
			return null;
		}
		return buildRoute(
			"/emails/[messageId]",
			{
				messageId,
				...(from ? { from } : {}),
			},
			notificationEventId,
		);
	}

	if (
		url.pathname === "/settings" ||
		url.pathname === "/settings/notifications" ||
		url.pathname === "/settings/household"
	) {
		if (!hasOnlyParams(params, [])) return null;
		return buildRoute(url.pathname, undefined, notificationEventId);
	}

	return null;
};
