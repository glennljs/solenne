import { useEffect } from "react";

import { initializeMetaAppEvents } from "@/lib/metaAppEvents";

type MetaAppEventsBridgeProps = {
	appId?: string;
	clientToken?: string;
};

export const MetaAppEventsBridge = ({
	appId,
	clientToken,
}: MetaAppEventsBridgeProps) => {
	useEffect(() => {
		initializeMetaAppEvents({ appId, clientToken });
	}, [appId, clientToken]);

	return null;
};
