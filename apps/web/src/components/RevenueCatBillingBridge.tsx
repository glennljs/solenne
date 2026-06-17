import { api } from "@convex/_generated/api";
import { useEffect } from "react";
import { useConvexQuery as useQuery } from "../lib/convexQuery";
import { log } from "../lib/logger";
import {
	ensureRevenueCatPurchases,
	getRevenueCatWebBillingKey,
} from "../lib/revenueCatWeb";

export const RevenueCatBillingBridge = () => {
	const user = useQuery(api.users.getCurrentUser);
	const publicKey = getRevenueCatWebBillingKey();

	useEffect(() => {
		if (!publicKey || !user?._id) return;
		try {
			ensureRevenueCatPurchases({ apiKey: publicKey, appUserId: user._id });
		} catch (error) {
			log.warn("RevenueCat web SDK configuration failed", { error });
		}
	}, [publicKey, user?._id]);

	return null;
};
