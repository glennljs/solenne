import {
	createContext,
	type PropsWithChildren,
	useCallback,
	useContext,
	useMemo,
	useRef
} from "react";

import type { SheetRef } from "@/design/primitives/Sheet";
import { CreateTaskSheet } from "@/screens/CreateTaskSheet";

type CreateTaskSheetContextValue = {
	openCreateTaskSheet: () => void;
};

const CreateTaskSheetContext =
	createContext<CreateTaskSheetContextValue | null>(null);

export const CreateTaskSheetProvider = ({ children }: PropsWithChildren) => {
	const sheetRef = useRef<SheetRef>(null);

	const openCreateTaskSheet = useCallback(() => {
		sheetRef.current?.present();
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
			<CreateTaskSheet sheetRef={sheetRef} />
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
