const metaPixelId = import.meta.env.VITE_META_PIXEL_ID?.trim();

type MetaEventName = "CompleteRegistration";
type MetaEventProperties = Record<
	string,
	string | number | boolean | null | undefined
>;
type MetaFbq = {
	(...args: unknown[]): void;
	callMethod?: (...args: unknown[]) => void;
	loaded?: boolean;
	push?: MetaFbq;
	queue?: unknown[];
	version?: string;
};

declare global {
	interface Window {
		_fbq?: MetaFbq;
		fbq?: MetaFbq;
	}
}

let initialized = false;

function isEnabled() {
	return Boolean(metaPixelId) && import.meta.env.PROD;
}

function installMetaPixelScript() {
	if (window.fbq) {
		return;
	}

	const fbq = ((...args: unknown[]) => {
		if (fbq.callMethod) {
			fbq.callMethod(...args);
			return;
		}
		fbq.queue?.push(args);
	}) as MetaFbq;

	fbq.loaded = true;
	fbq.push = fbq;
	fbq.queue = [];
	fbq.version = "2.0";

	window.fbq = fbq;
	window._fbq = fbq;

	const script = document.createElement("script");
	script.async = true;
	script.id = "meta-pixel-script";
	script.src = "https://connect.facebook.net/en_US/fbevents.js";

	const firstScript = document.getElementsByTagName("script")[0];
	if (firstScript?.parentNode) {
		firstScript.parentNode.insertBefore(script, firstScript);
		return;
	}
	document.head.appendChild(script);
}

export function initMetaPixel() {
	if (initialized || typeof window === "undefined" || !isEnabled()) {
		return;
	}

	installMetaPixelScript();
	window.fbq?.("init", metaPixelId);
	initialized = true;
}

function trackMetaEvent(
	eventName: MetaEventName,
	properties: MetaEventProperties = {},
	options: { eventId?: string } = {},
) {
	if (typeof window === "undefined" || !isEnabled()) {
		return;
	}

	initMetaPixel();
	if (options.eventId) {
		window.fbq?.("track", eventName, properties, { eventID: options.eventId });
		return;
	}
	window.fbq?.("track", eventName, properties);
}

export function trackMetaCompleteRegistration(eventId: string) {
	trackMetaEvent("CompleteRegistration", {}, { eventId });
}
