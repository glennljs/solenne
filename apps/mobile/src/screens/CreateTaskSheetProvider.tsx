import type { Id } from "@convex/_generated/dataModel";
import type { CreateItemDraft, QuickCreateDraft } from "@solenne/planning";
import {
	createContext,
	type PropsWithChildren,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState,
} from "react";

import type { SheetRef } from "@/design/primitives/Sheet";
import {
	CreateTaskSheet,
	type CreateTaskSheetCandidate,
	type CreateTaskSheetRequest,
	type CreateTaskSheetSource,
} from "@/screens/CreateTaskSheet";

type OpenCreateTaskSheetOptions = {
	source?: CreateTaskSheetSource;
	initialValues?: CreateItemDraft<Id<"users">>;
};

type CreateTaskSheetContextValue = {
	openCreateTaskSheet: (options?: OpenCreateTaskSheetOptions) => void;
	openItemTaskSheet: (
		itemId: Id<"items">,
		options?: { source?: CreateTaskSheetSource },
	) => void;
	openCandidateTaskSheet: (
		candidate: CreateTaskSheetCandidate,
		options?: { source?: CreateTaskSheetSource },
	) => void;
	openDraftEditSheet: (
		draft: QuickCreateDraft<Id<"users">>,
		onResolve: (edited: QuickCreateDraft<Id<"users">>) => void,
		options?: { source?: CreateTaskSheetSource },
	) => void;
};

const CreateTaskSheetContext =
	createContext<CreateTaskSheetContextValue | null>(null);

export const CreateTaskSheetProvider = ({ children }: PropsWithChildren) => {
	const sheetRef = useRef<SheetRef>(null);
	const requestIdRef = useRef(0);
	const [request, setRequest] = useState<CreateTaskSheetRequest>({
		mode: "create",
		source: "inbox",
		requestId: 0,
	});

	const openCreateTaskSheet = useCallback(
		(options?: OpenCreateTaskSheetOptions) => {
			requestIdRef.current += 1;
			setRequest({
				mode: "create",
				source: options?.source ?? "inbox",
				initialValues: options?.initialValues,
				requestId: requestIdRef.current,
			});
			requestAnimationFrame(() => {
				sheetRef.current?.present();
			});
		},
		[],
	);

	const openItemTaskSheet = useCallback(
		(itemId: Id<"items">, options?: { source?: CreateTaskSheetSource }) => {
			requestIdRef.current += 1;
			setRequest({
				mode: "item",
				source: options?.source ?? "inbox",
				itemId,
				requestId: requestIdRef.current,
			});
			requestAnimationFrame(() => {
				sheetRef.current?.present();
			});
		},
		[],
	);

	const openCandidateTaskSheet = useCallback(
		(
			candidate: CreateTaskSheetCandidate,
			options?: { source?: CreateTaskSheetSource },
		) => {
			requestIdRef.current += 1;
			setRequest({
				mode: "candidate",
				source: options?.source ?? "inbox",
				candidate,
				requestId: requestIdRef.current,
			});
			requestAnimationFrame(() => {
				sheetRef.current?.present();
			});
		},
		[],
	);

	const openDraftEditSheet = useCallback(
		(
			draft: QuickCreateDraft<Id<"users">>,
			onResolve: (edited: QuickCreateDraft<Id<"users">>) => void,
			options?: { source?: CreateTaskSheetSource },
		) => {
			requestIdRef.current += 1;
			setRequest({
				mode: "draftEdit",
				source: options?.source ?? "inbox",
				draft,
				onResolve,
				requestId: requestIdRef.current,
			});
			requestAnimationFrame(() => {
				sheetRef.current?.present();
			});
		},
		[],
	);

	const value = useMemo(
		() => ({
			openCreateTaskSheet,
			openItemTaskSheet,
			openCandidateTaskSheet,
			openDraftEditSheet,
		}),
		[
			openCreateTaskSheet,
			openItemTaskSheet,
			openCandidateTaskSheet,
			openDraftEditSheet,
		],
	);

	return (
		<CreateTaskSheetContext.Provider value={value}>
			{children}
			<CreateTaskSheet sheetRef={sheetRef} request={request} />
		</CreateTaskSheetContext.Provider>
	);
};

export const useCreateTaskSheet = () => {
	const context = useContext(CreateTaskSheetContext);

	if (!context) {
		throw new Error(
			"useCreateTaskSheet must be used within CreateTaskSheetProvider.",
		);
	}

	return context;
};
