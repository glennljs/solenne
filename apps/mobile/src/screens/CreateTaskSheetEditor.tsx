import type { RefObject } from "react";
import { Text, View } from "react-native";

import { Button, Input } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { CreateTaskSheetCandidateEvidence } from "./CreateTaskSheetCandidateEvidence";
import type {
	CreateTaskSheetHousehold,
	CreateTaskSheetMembers,
} from "./CreateTaskSheetEditorTypes";
import { CreateTaskSheetFooter } from "./CreateTaskSheetFooter";
import { CreateTaskSheetFormFields } from "./CreateTaskSheetFormFields";
import type {
	CreateTaskSheetItemDetail,
	CreateTaskSheetRequest,
	MobilePlanningFormState,
} from "./CreateTaskSheetSession";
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
	const isDraftEdit = request.mode === "draftEdit";
	const draftNeedsReview =
		request.mode === "draftEdit" && request.draft.requiresReview;
	const draftAmbiguousTiming =
		request.mode === "draftEdit" ? request.draft.ambiguousTimingText : null;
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
			{draftNeedsReview ? (
				<View className="rounded-lg border border-[#e6c45e] bg-[#fdf6e3] px-3 py-2.5">
					<Text className="text-[#8a6d1f] font-body-medium text-[13px] leading-[18px]">
						Double-check the highlighted details before adding
						{draftAmbiguousTiming
							? ` — “${draftAmbiguousTiming}” was unclear`
							: ""}
						.
					</Text>
				</View>
			) : null}

			<Input
				bottomSheet
				autoFocus={request.mode === "create"}
				placeholder="What needs to happen?"
				returnKeyType="done"
				value={form.title}
				onChangeText={(text) => {
					updateField("title", text);
					if (error && text.trim()) setError(null);
				}}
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

			{isDraftEdit ? (
				<Button isLoading={isSaving} size="lg" onPress={handleSave}>
					{draftNeedsReview ? "Looks good — add it" : "Save changes"}
				</Button>
			) : (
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
					onReopen={() => handleStatusChange("active")}
				/>
			)}
		</>
	);
};
