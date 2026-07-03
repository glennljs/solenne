import { useConvexAuth, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { api } from "@/convex/api";
import { SolenneTodayWidget } from "./SolenneTodayWidget";
import { buildTodayWidgetTimeline } from "./todayWidgetTimeline";

/**
 * Keeps the home-screen widget in sync with the household's day.
 *
 * Convex live queries re-fire this on any relevant data change while the app
 * runs; the AppState listener rebuilds the timeline with a fresh `now` on
 * foreground. When auth is lost (sign-out or expired session) the widget is
 * reset to the signed-out placeholder so household data never lingers on the
 * home screen. On Android expo-widgets is a no-op stub, so this bridge is
 * safely inert there.
 */
export const WidgetSyncBridge = () => {
	const { isAuthenticated, isLoading } = useConvexAuth();
	const household = useQuery(
		api.households.getCurrentHousehold,
		isAuthenticated ? {} : "skip",
	);
	const snapshot = useQuery(
		api.widget.getTodaySnapshot,
		isAuthenticated && household ? { householdId: household._id } : "skip",
	);
	const [foregroundedAt, setForegroundedAt] = useState(0);

	useEffect(() => {
		const subscription = AppState.addEventListener("change", (state) => {
			if (state === "active") setForegroundedAt(Date.now());
		});
		return () => subscription.remove();
	}, []);

	useEffect(() => {
		if (isLoading || !foregroundedAt) return;
		if (!isAuthenticated) {
			SolenneTodayWidget.updateSnapshot({
				state: "signedOut",
				dateLabel: "",
				inboxCount: 0,
				rows: [],
				extraCount: 0,
			});
			return;
		}
		if (!snapshot) return;
		SolenneTodayWidget.updateTimeline(
			buildTodayWidgetTimeline(snapshot, Date.now()),
		);
	}, [isAuthenticated, isLoading, snapshot, foregroundedAt]);

	return null;
};
