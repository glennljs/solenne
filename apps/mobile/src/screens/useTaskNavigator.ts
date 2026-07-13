import type { Id } from "@convex/_generated/dataModel";
import type { CreateItemDraft, QuickCreateDraft } from "@solenne/planning";
import { useRouter } from "expo-router";
import { useMemo } from "react";

import { usePlanningWriteGate } from "@/billing/usePlanningWriteGate";
import type { TaskCandidate, TaskSource } from "@/screens/TaskSession";
import { registerTaskResolver } from "@/screens/taskRouteResolvers";

type OpenCreateTaskOptions = {
	source?: TaskSource;
	initialValues?: CreateItemDraft<Id<"users">, Id<"kids">>;
};

// The task editor used to be a bottom sheet opened imperatively through a context
// provider. It's now the full-screen `/task` route, so these helpers keep the
// same call-site API but navigate instead. Object payloads (candidate / draft /
// initialValues) ride through params as JSON; the draftEdit callback rides through
// the taskRouteResolvers registry.
export const useTaskNavigator = () => {
	const router = useRouter();
	const { ensureCanWrite } = usePlanningWriteGate();

	return useMemo(() => {
		const openCreateTask = (options?: OpenCreateTaskOptions) => {
			if (!ensureCanWrite("manual_create")) return;
			router.push({
				pathname: "/task",
				params: {
					mode: "create",
					source: options?.source ?? "inbox",
					...(options?.initialValues
						? { initialValues: JSON.stringify(options.initialValues) }
						: {}),
				},
			});
		};

		const openItemTask = (
			itemId: Id<"items">,
			options?: { source?: TaskSource },
		) => {
			router.push({
				pathname: "/task",
				params: {
					mode: "item",
					source: options?.source ?? "inbox",
					itemId,
				},
			});
		};

		const openCandidateTask = (
			candidate: TaskCandidate,
			options?: { source?: TaskSource },
		) => {
			router.push({
				pathname: "/task",
				params: {
					mode: "candidate",
					source: options?.source ?? "inbox",
					candidate: JSON.stringify(candidate),
				},
			});
		};

		const openDraftEdit = (
			draft: QuickCreateDraft<Id<"users">, Id<"kids">>,
			onResolve: (edited: QuickCreateDraft<Id<"users">, Id<"kids">>) => void,
			options?: { source?: TaskSource },
		) => {
			const resolverId = registerTaskResolver(onResolve);
			router.push({
				pathname: "/task",
				params: {
					mode: "draftEdit",
					source: options?.source ?? "inbox",
					draft: JSON.stringify(draft),
					resolverId,
				},
			});
		};

		return {
			openCreateTask,
			openItemTask,
			openCandidateTask,
			openDraftEdit,
		};
	}, [ensureCanWrite, router]);
};
