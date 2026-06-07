const STORAGE_KEY = "solenne.metaAttribution";

const ATTRIBUTION_PARAMS = [
	"fbclid",
	"utm_source",
	"utm_medium",
	"utm_campaign",
	"utm_term",
	"utm_content",
	"utm_id",
	"campaign_id",
	"adset_id",
	"ad_id",
	"gclid",
	"gbraid",
	"wbraid",
	"ttclid",
	"msclkid",
	"li_fat_id",
] as const;

type StoredMetaAttribution = {
	capturedAt: number;
	landingUrl: string;
	params: Partial<Record<(typeof ATTRIBUTION_PARAMS)[number], string>>;
};

function cleanOptional(value: string | null | undefined) {
	const trimmed = value?.trim();
	return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function safeSetStorage(storage: Storage, value: StoredMetaAttribution) {
	try {
		storage.setItem(STORAGE_KEY, JSON.stringify(value));
	} catch {
		// Storage can be unavailable in some private browsing contexts.
	}
}

function safeGetStorage(storage: Storage) {
	try {
		const stored = storage.getItem(STORAGE_KEY);
		if (!stored) return undefined;
		const parsed = JSON.parse(stored) as StoredMetaAttribution;
		if (!parsed || typeof parsed.capturedAt !== "number" || !parsed.params) {
			return undefined;
		}
		return parsed;
	} catch {
		return undefined;
	}
}

function readStoredAttribution() {
	if (typeof window === "undefined") {
		return undefined;
	}

	return (
		safeGetStorage(window.sessionStorage) ?? safeGetStorage(window.localStorage)
	);
}

function getCurrentAttributionParams() {
	const params: StoredMetaAttribution["params"] = {};
	const searchParams = new URLSearchParams(window.location.search);

	for (const key of ATTRIBUTION_PARAMS) {
		const value = cleanOptional(searchParams.get(key));
		if (value) {
			params[key] = value;
		}
	}

	return params;
}

function readCookie(name: string) {
	if (typeof document === "undefined") {
		return undefined;
	}

	const prefix = `${encodeURIComponent(name)}=`;
	for (const part of document.cookie.split(";")) {
		const cookie = part.trim();
		if (!cookie.startsWith(prefix)) continue;
		return cleanOptional(decodeURIComponent(cookie.slice(prefix.length)));
	}
	return undefined;
}

function getSanitizedEventSourceUrl() {
	const url = new URL(window.location.href);
	const allowed = new Set<string>(ATTRIBUTION_PARAMS);

	for (const key of Array.from(url.searchParams.keys())) {
		if (!allowed.has(key)) {
			url.searchParams.delete(key);
		}
	}

	return url.toString();
}

export function persistMetaAttributionFromCurrentUrl() {
	if (typeof window === "undefined") {
		return;
	}

	const params = getCurrentAttributionParams();
	if (Object.keys(params).length === 0) {
		return;
	}

	const value: StoredMetaAttribution = {
		capturedAt: Date.now(),
		landingUrl: window.location.href,
		params,
	};

	safeSetStorage(window.sessionStorage, value);
	safeSetStorage(window.localStorage, value);
}

export function getMetaBrowserAttribution() {
	if (typeof window === "undefined") {
		return {};
	}

	const stored = readStoredAttribution();
	const currentParams = getCurrentAttributionParams();
	const fbclid = currentParams.fbclid ?? stored?.params.fbclid;
	const fbc =
		readCookie("_fbc") ??
		(fbclid
			? `fb.1.${stored?.capturedAt ?? Date.now()}.${fbclid}`
			: undefined);

	return {
		eventSourceUrl: getSanitizedEventSourceUrl(),
		fbc,
		fbp: readCookie("_fbp"),
		userAgent: window.navigator.userAgent,
	};
}
