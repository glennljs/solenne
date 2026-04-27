import type { TokenStorage } from "@convex-dev/auth/react";
import type { ConvexReactClient } from "convex/react";
import { createContext, useContext } from "react";

export type AuthSessionPersistence = "local" | "session";

export const AUTH_SESSION_PERSISTENCE_KEY = "solenne.authSessionPersistence";

const convexAuthStorageKeys = [
	"__convexAuthJWT",
	"__convexAuthRefreshToken",
	"__convexAuthOAuthVerifier",
	"__convexAuthServerStateFetchTime",
];

type AuthSessionPersistenceContextValue = {
	persistence: AuthSessionPersistence;
	setPersistence: (persistence: AuthSessionPersistence) => void;
};

export const AuthSessionPersistenceContext =
	createContext<AuthSessionPersistenceContextValue>({
		persistence: "local",
		setPersistence: () => {},
	});

export const useAuthSessionPersistence = () =>
	useContext(AuthSessionPersistenceContext);

export const getConvexAuthStorageNamespace = (
	client: ConvexReactClient,
): string => {
	const address = (client as unknown as { address?: unknown }).address;
	return typeof address === "string" && address.length > 0
		? address
		: "solenne";
};

export const getStoredAuthSessionPersistence = (): AuthSessionPersistence => {
	if (typeof window === "undefined") {
		return "local";
	}
	return window.localStorage.getItem(AUTH_SESSION_PERSISTENCE_KEY) === "session"
		? "session"
		: "local";
};

export const getAuthTokenStorage = (
	persistence: AuthSessionPersistence,
): TokenStorage | undefined => {
	if (typeof window === "undefined") {
		return undefined;
	}
	return persistence === "session"
		? window.sessionStorage
		: window.localStorage;
};

export const setStoredAuthSessionPersistence = (
	persistence: AuthSessionPersistence,
	namespace: string,
) => {
	if (typeof window === "undefined") {
		return;
	}
	window.localStorage.setItem(AUTH_SESSION_PERSISTENCE_KEY, persistence);
	clearConvexAuthTokens(
		persistence === "session" ? window.localStorage : window.sessionStorage,
		namespace,
	);
};

const clearConvexAuthTokens = (storage: Storage, namespace: string) => {
	const escapedNamespace = namespace.replace(/[^a-zA-Z0-9]/g, "");
	for (const key of convexAuthStorageKeys) {
		storage.removeItem(`${key}_${escapedNamespace}`);
	}
};
