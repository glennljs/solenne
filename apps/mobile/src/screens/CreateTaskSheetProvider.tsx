import {
	createContext,
	type PropsWithChildren,
	useCallback,
	useContext,
	useMemo,
	useRef,
	useState
} from "react";
import type { Id } from "@convex/_generated/dataModel";
import type { CreateItemDraft } from "@solenne/planning";

import type { SheetRef } from "@/design/primitives/Sheet";
import {
	CreateTaskSheet,
	type CreateTaskSheetRequest,
	type CreateTaskSheetSource
} from "@/screens/CreateTaskSheet";

type OpenCreateTaskSheetOptions = {
	source?: CreateTaskSheetSource;
	initialValues?: CreateItemDraft<Id<"users">>;
};

type CreateTaskSheetContextValue = {
	openCreateTaskSheet: (options?: OpenCreateTaskSheetOptions) => void;
};

const CreateTaskSheetContext =
	createContext<CreateTaskSheetContextValue | null>(null);

export const CreateTaskSheetProvider = ({ children }: PropsWithChildren) => {
	const sheetRef = useRef<SheetRef>(null);
	const requestIdRef = useRef(0);
	const [request, setRequest] = useState<CreateTaskSheetRequest>({
		source: "inbox",
		requestId: 0
	});

	const openCreateTaskSheet = useCallback((options?: OpenCreateTaskSheetOptions) => {
		requestIdRef.current += 1;
		setRequest({
			source: options?.source ?? "inbox",
			initialValues: options?.initialValues,
			requestId: requestIdRef.current
		});
		requestAnimationFrame(() => {
			sheetRef.current?.present();
		});
	}, []);

	const value = useMemo(
		() => ({
			openCreateTaskSheet
		}),
		[openCreateTaskSheet]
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
			"useCreateTaskSheet must be used within CreateTaskSheetProvider."
		);
	}

	return context;
};
