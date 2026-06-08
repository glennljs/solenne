import type { Id } from "@convex/_generated/dataModel";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import type { CreateItemDraft, QuickCreateDraft } from "@solenne/planning";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo } from "react";
import {
	initialWindowMetrics,
	SafeAreaProvider,
} from "react-native-safe-area-context";

import type {
	CreateTaskSheetCandidate,
	CreateTaskSheetRequest,
	CreateTaskSheetSource,
} from "@/screens/CreateTaskSheetSession";
import { TaskScreen } from "@/screens/TaskScreen";
import { discardTaskResolver } from "@/screens/taskRouteResolvers";

type RouteParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined): string | undefined =>
	Array.isArray(value) ? value[0] : value;

// Rebuild the editor request from route params. Object payloads were JSON-encoded
// by useCreateTaskSheet; draftEdit also carries a resolverId into taskRouteResolvers.
const parseRequest = (params: RouteParams): CreateTaskSheetRequest => {
	const source: CreateTaskSheetSource =
		first(params.source) === "calendar" ? "calendar" : "inbox";

	switch (first(params.mode)) {
		case "item":
			return {
				mode: "item",
				source,
				itemId: first(params.itemId) as Id<"items">,
				requestId: 0,
			};
		case "candidate":
			return {
				mode: "candidate",
				source,
				candidate: JSON.parse(
					first(params.candidate) ?? "{}",
				) as CreateTaskSheetCandidate,
				requestId: 0,
			};
		case "draftEdit":
			return {
				mode: "draftEdit",
				source,
				draft: JSON.parse(first(params.draft) ?? "{}") as QuickCreateDraft<
					Id<"users">
				>,
				resolverId: first(params.resolverId) ?? "",
				requestId: 0,
			};
		default: {
			const initialValues = first(params.initialValues);
			return {
				mode: "create",
				source,
				initialValues: initialValues
					? (JSON.parse(initialValues) as CreateItemDraft<Id<"users">>)
					: undefined,
				requestId: 0,
			};
		}
	}
};

// Full-screen task editor route. Like Ask, it lives in its own native view
// controller (fullScreenModal), so it carries a local SafeAreaProvider (real modal
// insets) and BottomSheetModalProvider (so the date-picker spinner renders above
// this modal rather than behind it).
export default function TaskRoute() {
	const params = useLocalSearchParams();
	const request = useMemo(() => parseRequest(params), [params]);

	// If the user closes a proposal-edit without saving, drop its registered
	// resolver. Keyed on the stable id string so a re-render can't fire it early;
	// a save already consumed the resolver, making this a no-op.
	const resolverId =
		request.mode === "draftEdit" ? request.resolverId : undefined;
	useEffect(() => () => discardTaskResolver(resolverId), [resolverId]);

	return (
		<SafeAreaProvider initialMetrics={initialWindowMetrics}>
			<BottomSheetModalProvider>
				<TaskScreen request={request} />
			</BottomSheetModalProvider>
		</SafeAreaProvider>
	);
}
