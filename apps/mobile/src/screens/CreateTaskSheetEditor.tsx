import { type RefObject } from "react";
import { Text } from "react-native";

import { Input } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";

import {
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
};

export const CreateTaskSheetEditor = ({
	sheetRef,
	request,
	initialForm,
	household,
	members,
}: CreateTaskSheetEditorProps) => {
	const {
		form,
		isSaving,
		error,
		setError,
		updateField,
		handleTimingModeChange,
		handleAllDayChange,
		handleSave,
		handleApproveCandidate,
		handleDismissCandidate,
	} = useCreateTaskSheetEditorState({
		sheetRef,
		request,
		initialForm,
		household,
	});

	const isEditing = request.mode === "item" || request.mode === "candidate";
	const isCandidate = request.mode === "candidate";
	const showAssignee = members !== undefined && members.length >= 2;
	const hasTiming = form.timingMode !== "none";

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
				{isCandidate ? (
					<CreateTaskSheetCandidateEvidence candidate={request.candidate} />
				) : null}
			</CreateTaskSheetFormFields>

			{error ? (
				<Text className="text-[#a14545] font-body text-[13px] leading-[18px]">
					{error}
				</Text>
			) : null}

			<CreateTaskSheetFooter
				request={request}
				household={household}
				isEditing={isEditing}
				isCandidate={isCandidate}
				isSaving={isSaving}
				onSave={handleSave}
				onApproveCandidate={handleApproveCandidate}
				onDismissCandidate={handleDismissCandidate}
			/>
		</>
	);
};
