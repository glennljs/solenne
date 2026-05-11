import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { PlanningItemDetailBody } from "./PlanningItemDetailBody";
import { PlanningItemDetailFooter } from "./PlanningItemDetailFooter";
import { PlanningItemDetailHeader } from "./PlanningItemDetailHeader";
import type {
	HouseholdMemberOption,
	PlanningItemDetailMode,
} from "./PlanningItemDetailPanel.shared";
import {
	createFormState,
	type DrawerRecord,
	focusPlanningValidationField,
	getPlanningFormValidationError,
	type PlanningFormState,
} from "./planningItemDrawerShared";
import { usePlanningItemDrawerDraft } from "./usePlanningItemDrawerDraft";

export { mapHouseholdMembersToDetailOptions } from "./PlanningItemDetailPanel.shared";

const useScrollToElement = (
	shouldScroll: boolean,
	elementRef: RefObject<HTMLDivElement | null>,
) => {
	useLayoutEffect(() => {
		if (!shouldScroll || !elementRef.current) return;
		elementRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
	}, [shouldScroll, elementRef]);
};

interface PlanningItemDetailPanelProps {
	mode: PlanningItemDetailMode;
	record: DrawerRecord | null;
	recordIdentity: string;
	open: boolean;
	loading: boolean;
	householdMembers: HouseholdMemberOption[] | null | undefined;
	inflightAction: string | null;
	actionError: string | null;
	saveMessage: string | null;
	confidencePercent: number | null;
	showFlagForm: boolean;
	flagCategory: string | null;
	flagComment: string;
	onClose: () => void;
	onViewFullEmail?: () => void;
	onInteraction: () => void;
	onSave: (form: PlanningFormState) => Promise<boolean>;
	onApprove: (form: PlanningFormState, hasChanges: boolean) => void;
	onDismissCandidate: () => void;
	onDismissItem: () => void;
	onMarkDone: () => void;
	onMoveToWaiting: () => void;
	onReopen: () => void;
	onFlagCategoryChange: (value: string) => void;
	onFlagCommentChange: (value: string) => void;
	onShowFlagFormChange: (open: boolean) => void;
	onFlagSubmit: () => void;
}

export const PlanningItemDetailPanel = ({
	mode,
	record,
	recordIdentity,
	open,
	loading,
	householdMembers,
	inflightAction,
	actionError,
	saveMessage,
	confidencePercent,
	showFlagForm,
	flagCategory,
	flagComment,
	onClose,
	onInteraction,
	onSave,
	onApprove,
	onDismissCandidate,
	onDismissItem,
	onMarkDone,
	onMoveToWaiting,
	onReopen,
	onFlagCategoryChange,
	onFlagCommentChange,
	onShowFlagFormChange,
	onFlagSubmit,
	onViewFullEmail,
}: PlanningItemDetailPanelProps) => {
	const flagFormRef = useRef<HTMLDivElement>(null);

	useScrollToElement(showFlagForm, flagFormRef);

	if (loading) {
		return (
			<div className="flex-1 px-5 py-12 text-sm text-espresso-50">
				Loading item details...
			</div>
		);
	}

	if (!record) return null;

	return (
		<PlanningItemDetailPanelEditor
			mode={mode}
			record={record}
			recordIdentity={recordIdentity}
			open={open}
			householdMembers={householdMembers}
			inflightAction={inflightAction}
			actionError={actionError}
			saveMessage={saveMessage}
			confidencePercent={confidencePercent}
			showFlagForm={showFlagForm}
			flagCategory={flagCategory}
			flagComment={flagComment}
			onClose={onClose}
			onViewFullEmail={onViewFullEmail}
			onInteraction={onInteraction}
			onSave={onSave}
			onApprove={onApprove}
			onDismissCandidate={onDismissCandidate}
			onDismissItem={onDismissItem}
			onMarkDone={onMarkDone}
			onMoveToWaiting={onMoveToWaiting}
			onReopen={onReopen}
			onFlagCategoryChange={onFlagCategoryChange}
			onFlagCommentChange={onFlagCommentChange}
			onShowFlagFormChange={onShowFlagFormChange}
			onFlagSubmit={onFlagSubmit}
			flagFormRef={flagFormRef}
		/>
	);
};

interface PlanningItemDetailPanelEditorProps
	extends Omit<PlanningItemDetailPanelProps, "loading" | "record"> {
	record: DrawerRecord;
	flagFormRef: RefObject<HTMLDivElement | null>;
}

const PlanningItemDetailPanelEditor = ({
	mode,
	record,
	householdMembers,
	inflightAction,
	actionError,
	saveMessage,
	confidencePercent,
	showFlagForm,
	flagCategory,
	flagComment,
	onClose,
	onInteraction,
	onSave,
	onApprove,
	onDismissCandidate,
	onDismissItem,
	onMarkDone,
	onMoveToWaiting,
	onReopen,
	onFlagCategoryChange,
	onFlagCommentChange,
	onShowFlagFormChange,
	onFlagSubmit,
	onViewFullEmail,
	flagFormRef,
}: PlanningItemDetailPanelEditorProps) => {
	const [showErrors, setShowErrors] = useState(false);
	const {
		form,
		isDirty,
		updateField,
		updateTimingMode,
		handleAllDayChange,
		markSaved,
	} = usePlanningItemDrawerDraft({
		initialForm: createFormState(record),
	});

	const members = householdMembers ?? [];
	const validationError = getPlanningFormValidationError(form);
	const displayError = showErrors ? validationError : null;
	const status = mode === "item" ? record.status : undefined;
	const isWaiting = status === "waiting";

	const revealValidationError = () => {
		if (!validationError) return false;
		setShowErrors(true);
		focusPlanningValidationField(validationError.field);
		return true;
	};

	const handleSave = async () => {
		if (revealValidationError()) return;
		const saved = await onSave(form);
		if (saved) {
			markSaved();
			setShowErrors(false);
		}
	};

	const handleApprove = () => {
		if (revealValidationError()) return;
		onApprove(form, isDirty);
	};

	return (
		<>
			<PlanningItemDetailHeader
				itemType={form.itemType}
				status={status}
				onClose={onClose}
			/>
			<div className="flex-1 overflow-y-auto">
				{isWaiting ? (
					<div className="border-b border-oat-light bg-solenne-amber/[0.06] px-5 py-2">
						<p className="m-0 text-xs text-espresso-50">
							This item is out of the active queue until reopened.
						</p>
					</div>
				) : null}
				<PlanningItemDetailBody
					content={{
						mode,
						record,
						form,
						members,
						confidencePercent,
						validationError: displayError,
					}}
					flagForm={{
						open: showFlagForm,
						category: flagCategory,
						comment: flagComment,
						inflightAction,
						ref: flagFormRef,
					}}
					callbacks={{
						onFormChange: updateField,
						onAllDayChange: handleAllDayChange,
						onTimingModeChange: updateTimingMode,
						onInteraction,
						onViewFullEmail,
						onFlagCategoryChange,
						onFlagCommentChange,
						onShowFlagFormChange,
						onFlagSubmit,
					}}
				/>
			</div>
			<PlanningItemDetailFooter
				state={{
					mode,
					hasChanges: isDirty,
					showFlagForm,
					inflightAction,
					validationError: displayError?.message ?? null,
					actionError,
					saveMessage,
					status,
				}}
				actions={{
					onSave: () => void handleSave(),
					onApprove: handleApprove,
					onDismissCandidate,
					onDismissItem,
					onMarkDone,
					onMoveToWaiting,
					onReopen,
					onShowFlagFormChange,
				}}
			/>
		</>
	);
};
