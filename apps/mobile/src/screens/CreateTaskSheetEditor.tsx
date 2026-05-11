import { type RefObject } from "react";
import { Text } from "react-native";

import { Input } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";

import {
	type CreateTaskSheetItemDetail,
	type CreateTaskSheetRequest,
	type MobilePlanningFormState,
} from "./CreateTaskSheetSession";
import { CreateTaskSheetCandidateEvidence } from "./CreateTaskSheetCandidateEvidence";
import { CreateTaskSheetFooter } from "./CreateTaskSheetFooter";
import { CreateTaskSheetFormFields } from "./CreateTaskSheetFormFields";
import type {
	CreateTaskSheetHousehold,
	CreateTaskSheetMembers,
} from "./CreateTaskSheetEditorTypes";
import { useCreateTaskSheetEditorState } from "./useCreateTaskSheetEditorState";

type CreateTaskSheetEditorProps = {
	sheetRef: RefObject<SheetRef | null>;
	request: CreateTaskSheetRequest;
	initialForm: MobilePlanningFormState;
	household: CreateTaskSheetHousehold;
	members: CreateTaskSheetMembers;
	itemDetail?: CreateTaskSheetItemDetail | null;
};

export const CreateTaskSheetEditor = ({
	sheetRef,
	request,
	initialForm,
	household,
	members,
	itemDetail,
}: CreateTaskSheetEditorProps) => {
	const {
		form,
		hasChanges,
		isSaving,
		error,
		saveMessage,
		showFlagForm,
		flagCategory,
		flagComment,
		setError,
		setShowFlagForm,
		updateField,
		handleTimingModeChange,
		handleAllDayChange,
		handleSave,
		handleApproveCandidate,
		handleDismissCandidate,
		handleFlagCategoryChange,
		handleFlagCommentChange,
		handleFlagCandidate,
		handleDismissItem,
		handleStatusChange,
		handleViewFullEmail,
	} = useCreateTaskSheetEditorState({
		sheetRef,
		request,
		initialForm,
		household,
		itemDetail,
	});

	const isEditing = request.mode === "item" || request.mode === "candidate";
	const isCandidate = request.mode === "candidate";
	const isItem = request.mode === "item";
	const showAssignee = members !== undefined && members.length >= 2;
	const hasTiming = form.timingMode !== "none";
	const sourceRecord =
		request.mode === "candidate"
			? request.candidate
			: request.mode === "item"
				? itemDetail
				: null;

	return (
		<>
			<Input
				autoFocus={!isEditing}
				placeholder="What needs to happen?"
				returnKeyType="done"
				value={form.title}
				onChangeText={(text) => {
					updateField("title", text);
					if (error && text.trim()) setError(null);
				}}
				onSubmitEditing={handleSave}
			/>

			<CreateTaskSheetFormFields
				form={form}
				members={members}
				showAssignee={showAssignee}
				hasTiming={hasTiming}
				onFieldChange={updateField}
				onAllDayChange={handleAllDayChange}
				onTimingModeChange={handleTimingModeChange}
			>
				{sourceRecord && (isCandidate || isItem) ? (
					<CreateTaskSheetCandidateEvidence
						mode={isCandidate ? "candidate" : "item"}
						record={sourceRecord}
						onViewFullEmail={handleViewFullEmail}
					/>
				) : null}
			</CreateTaskSheetFormFields>

			{error ? (
				<Text className="text-[#a14545] font-body text-[13px] leading-[18px]">
					{error}
				</Text>
			) : null}

			{saveMessage ? (
				<Text className="text-sage font-body text-[13px] leading-[18px]">
					{saveMessage}
				</Text>
			) : null}

			<CreateTaskSheetFooter
				request={request}
				household={household}
				status={itemDetail?.status}
				hasChanges={hasChanges}
				showFlagForm={showFlagForm}
				flagCategory={flagCategory}
				flagComment={flagComment}
				isEditing={isEditing}
				isCandidate={isCandidate}
				isSaving={isSaving}
				onSave={handleSave}
				onApproveCandidate={handleApproveCandidate}
				onDismissCandidate={handleDismissCandidate}
				onFlagCategoryChange={handleFlagCategoryChange}
				onFlagCommentChange={handleFlagCommentChange}
				onShowFlagFormChange={setShowFlagForm}
				onFlagCandidate={handleFlagCandidate}
				onDismissItem={handleDismissItem}
				onMarkDone={() => handleStatusChange("done")}
				onMoveToWaiting={() => handleStatusChange("waiting")}
				onReopen={() => handleStatusChange("active")}
			/>
		</>
	);
};
