import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { persistMetaAttributionFromCurrentUrl } from "../lib/metaAttribution";

export const MetaAttributionCapture = () => {
	const href = useRouterState({ select: (state) => state.location.href });

	useEffect(() => {
		if (href) {
			persistMetaAttributionFromCurrentUrl();
		}
	}, [href]);

	return null;
};
