import type { RefObject } from "react";
import { Text, View } from "react-native";

import { Button, Input } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { CreateTaskSheetCandidateEvidence } from "./CreateTaskSheetCandidateEvidence";
import { CreateTaskSheetDraftList } from "./CreateTaskSheetDraftList";
import type {
	CreateTaskSheetHousehold,
	CreateTaskSheetMembers,
} from "./CreateTaskSheetEditorTypes";
import { CreateTaskSheetFooter } from "./CreateTaskSheetFooter";
import { CreateTaskSheetFormFields } from "./CreateTaskSheetFormFields";
import { CreateTaskSheetQuickCapture } from "./CreateTaskSheetQuickCapture";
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
		captureText,
		isParsing,
		parseResult,
		drafts,
		appliedDraft,
		createdIndices,
		isEditingDraft,
		listView,
		captureDisabled,
		setCaptureText,
		handleParse,
		handleEditDraft,
		handleBackToDrafts,
		handleAddAll,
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
	const isCreate = request.mode === "create";
	// A 1-draft parse fills the form; surface its review warning the same way the
	// assistant draftEdit flow does, falling back to the draft's ambiguous timing.
	const appliedNeedsReview = isCreate && Boolean(appliedDraft?.requiresReview);
	const showReviewBanner = draftNeedsReview || appliedNeedsReview;
	const reviewAmbiguousTiming =
		draftAmbiguousTiming ??
		(isCreate ? (appliedDraft?.ambiguousTimingText ?? null) : null);
	const showOrDivider = isCreate && !listView && !appliedDraft;
	const errorNode = error ? (
		<Text className="text-[#a14545] font-body text-[13px] leading-[18px]">
			{error}
		</Text>
	) : null;

	return (
		<>
			{isCreate ? (
				<CreateTaskSheetQuickCapture
					text={captureText}
					onChangeText={setCaptureText}
					onParse={handleParse}
					isParsing={isParsing}
					disabled={captureDisabled}
					parseResult={parseResult}
				/>
			) : null}

			{listView ? (
				<>
					<CreateTaskSheetDraftList
						drafts={drafts}
						createdIndices={createdIndices}
						busy={isSaving}
						onEditDraft={handleEditDraft}
						onAddAll={handleAddAll}
					/>
					{errorNode}
				</>
			) : (
				<>
					{showOrDivider ? (
						<View className="flex-row items-center gap-3">
							<View className="h-px flex-1 bg-oat-light" />
							<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">
								or
							</Text>
							<View className="h-px flex-1 bg-oat-light" />
						</View>
					) : null}

					{showReviewBanner ? (
						<View className="rounded-lg border border-[#e6c45e] bg-[#fdf6e3] px-3 py-2.5">
							<Text className="text-[#8a6d1f] font-body-medium text-[13px] leading-[18px]">
								Double-check the highlighted details before adding
								{reviewAmbiguousTiming
									? ` — “${reviewAmbiguousTiming}” was unclear`
									: ""}
								.
							</Text>
						</View>
					) : null}

					<Input
						bottomSheet
						autoFocus={false}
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

					{errorNode}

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
							primaryCreateLabel={
								isCreate && isEditingDraft ? "Back to drafts" : undefined
							}
							onSave={
								isCreate && isEditingDraft ? handleBackToDrafts : handleSave
							}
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
			)}
		</>
	);
};
