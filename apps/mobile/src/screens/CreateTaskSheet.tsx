import { useQuery } from "convex/react";
import type { RefObject } from "react";
import { Text, useWindowDimensions, View } from "react-native";

import { api } from "@/convex/api";
import { Sheet } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";

import { CreateTaskSheetEditor } from "./CreateTaskSheetEditor";
import {
	type CreateTaskSheetRequest,
	createEmptyForm,
	createFormFromCandidate,
	createFormFromDraft,
	createFormFromItem,
	createFormFromQuickCreateDraft,
} from "./CreateTaskSheetSession";

export type {
	CreateTaskSheetCandidate,
	CreateTaskSheetRequest,
	CreateTaskSheetSource,
} from "./CreateTaskSheetSession";

type CreateTaskSheetProps = {
	sheetRef: RefObject<SheetRef | null>;
	request: CreateTaskSheetRequest;
};

export const CreateTaskSheet = ({
	sheetRef,
	request,
}: CreateTaskSheetProps) => {
	const { height: windowHeight } = useWindowDimensions();
	const household = useQuery(api.households.getCurrentHousehold);
	const item = useQuery(
		api.items.getById,
		request.mode === "item" ? { itemId: request.itemId } : "skip",
	);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);

	const isEditing = request.mode === "item" || request.mode === "candidate";
	const isCandidate = request.mode === "candidate";
	const isDraftEdit = request.mode === "draftEdit";
	const isItemLoading = request.mode === "item" && item === undefined;
	const itemMissingError =
		request.mode === "item" && item === null
			? "This item is no longer available."
			: null;
	const initialForm =
		request.mode === "create"
			? createFormFromDraft(request.initialValues)
			: request.mode === "draftEdit"
				? createFormFromQuickCreateDraft(request.draft)
				: request.mode === "candidate"
					? createFormFromCandidate(request.candidate)
					: item
						? createFormFromItem(item)
						: createEmptyForm();

	return (
		<Sheet
			ref={sheetRef}
			title={
				isCandidate || isDraftEdit
					? "Review item"
					: isEditing
						? "Edit item"
						: "New item"
			}
		>
			{isItemLoading ? (
				<View style={{ minHeight: windowHeight * 0.7 }}>
					<Text className="text-espresso-50 font-body-medium text-[13px] leading-[18px]">
						Loading item...
					</Text>
				</View>
			) : null}

			{itemMissingError ? (
				<Text className="text-[#a14545] font-body text-[13px] leading-[18px]">
					{itemMissingError}
				</Text>
			) : null}

			{!isItemLoading && !itemMissingError ? (
				<CreateTaskSheetEditor
					key={request.requestId}
					sheetRef={sheetRef}
					request={request}
					initialForm={initialForm}
					household={household}
					members={members}
					itemDetail={request.mode === "item" ? item : null}
				/>
			) : null}
		</Sheet>
	);
};
