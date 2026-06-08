import type { Id } from "@convex/_generated/dataModel";
import type { CreateItemDraft, QuickCreateDraft } from "@solenne/planning";
import { useRouter } from "expo-router";
import { useMemo } from "react";

import type {
	CreateTaskSheetCandidate,
	CreateTaskSheetSource,
} from "@/screens/CreateTaskSheetSession";
import { registerTaskResolver } from "@/screens/taskRouteResolvers";

type OpenCreateTaskSheetOptions = {
	source?: CreateTaskSheetSource;
	initialValues?: CreateItemDraft<Id<"users">>;
};

// The task editor used to be a bottom sheet opened imperatively through this
// provider. It's now the full-screen `/task` route, so these helpers keep the
// same call-site API but navigate instead of presenting a sheet. Object payloads
// (candidate / draft / initialValues) ride through params as JSON; the draftEdit
// callback rides through the taskRouteResolvers registry.
export const useCreateTaskSheet = () => {
	const router = useRouter();

	return useMemo(() => {
		const openCreateTaskSheet = (options?: OpenCreateTaskSheetOptions) => {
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

		const openItemTaskSheet = (
			itemId: Id<"items">,
			options?: { source?: CreateTaskSheetSource },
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

		const openCandidateTaskSheet = (
			candidate: CreateTaskSheetCandidate,
			options?: { source?: CreateTaskSheetSource },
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

		const openDraftEditSheet = (
			draft: QuickCreateDraft<Id<"users">>,
			onResolve: (edited: QuickCreateDraft<Id<"users">>) => void,
			options?: { source?: CreateTaskSheetSource },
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
			openCreateTaskSheet,
			openItemTaskSheet,
			openCandidateTaskSheet,
			openDraftEditSheet,
		};
	}, [router]);
};
