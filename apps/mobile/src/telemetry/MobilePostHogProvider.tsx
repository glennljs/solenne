import { useMemo, type PropsWithChildren } from "react";
import { PostHogProvider } from "posthog-react-native";

import { createPostHogClient } from "@/lib/posthog";

type MobilePostHogProviderProps = PropsWithChildren<{
	host?: string;
	apiKey?: string;
}>;

export const MobilePostHogProvider = ({
	apiKey,
	children,
	host
}: MobilePostHogProviderProps) => {
	const client = useMemo(() => createPostHogClient(apiKey, host), [apiKey, host]);

	if (!client) {
		return children;
	}

	return (
		<PostHogProvider
			autocapture={false}
			client={client}
			style={{ flex: 1 }}
		>
			{children}
		</PostHogProvider>
	);
};

