import { api } from "@convex/_generated/api";
import { useAction, useConvexAuth, useMutation } from "convex/react";
import { useEffect, useRef } from "react";
import { useConvexQuery as useQuery } from "../lib/convexQuery";
import { getMetaBrowserAttribution } from "../lib/metaAttribution";
import { trackMetaCompleteRegistration } from "../lib/metaPixel";

export const MetaSignupConversionBridge = () => {
	const { isAuthenticated, isLoading } = useConvexAuth();
	const user = useQuery(api.users.getCurrentUser);
	const reserveCompleteRegistration = useMutation(
		api.meta_conversions.reserveCompleteRegistration,
	);
	const sendCompleteRegistration = useAction(
		api.meta_conversions.sendCompleteRegistration,
	);
	const inFlightRef = useRef(false);
	const attemptedEventIdsRef = useRef(new Set<string>());

	useEffect(() => {
		if (isLoading || !isAuthenticated || !user?._id || inFlightRef.current) {
			return;
		}

		inFlightRef.current = true;
		void (async () => {
			try {
				const reservation = await reserveCompleteRegistration({});
				if (!reservation.eligible) {
					return;
				}

				if (attemptedEventIdsRef.current.has(reservation.eventId)) {
					return;
				}
				attemptedEventIdsRef.current.add(reservation.eventId);

				trackMetaCompleteRegistration(reservation.eventId);
				await sendCompleteRegistration({
					eventId: reservation.eventId,
					...getMetaBrowserAttribution(),
				});
			} catch {
				// Conversion tracking must never interrupt auth or onboarding.
			} finally {
				inFlightRef.current = false;
			}
		})();
	}, [
		isAuthenticated,
		isLoading,
		reserveCompleteRegistration,
		sendCompleteRegistration,
		user?._id,
	]);

	return null;
};
