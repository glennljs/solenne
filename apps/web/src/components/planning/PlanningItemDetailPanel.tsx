import {
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { PlanningItemDetailBody } from "./PlanningItemDetailBody";
import { PlanningItemDetailFooter } from "./PlanningItemDetailFooter";
import { PlanningItemDetailHeader } from "./PlanningItemDetailHeader";
import {
	createDetailDraft,
	type HouseholdMemberOption,
	type PlanningItemDetailDraft,
	type PlanningItemDetailMode,
	serializePlanningItemDetailDraft,
} from "./PlanningItemDetailPanel.shared";
import type { DrawerRecord } from "./planningItemDrawerShared";

export {
	mapHouseholdMembersToDetailOptions,
	type PlanningItemDetailDraft,
} from "./PlanningItemDetailPanel.shared";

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
	onSave: (draft: PlanningItemDetailDraft) => Promise<boolean>;
	onApprove: (draft: PlanningItemDetailDraft, hasChanges: boolean) => void;
	onDismissCandidate: () => void;
	onDeleteItem: () => void;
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
	onSave,
	onApprove,
	onDismissCandidate,
	onDeleteItem,
	onFlagCategoryChange,
	onFlagCommentChange,
	onShowFlagFormChange,
	onFlagSubmit,
}: PlanningItemDetailPanelProps) => {
	const [draft, setDraft] = useState<PlanningItemDetailDraft | null>(() =>
		!loading && record ? createDetailDraft(record) : null,
	);
	const [baseline, setBaseline] = useState<PlanningItemDetailDraft | null>(
		() => (!loading && record ? createDetailDraft(record) : null),
	);
	const [initializedRecordIdentity, setInitializedRecordIdentity] = useState<
		string | null
	>(() => (!loading && record ? recordIdentity : null));
	const previousOpenRef = useRef(open);

	useEffect(() => {
		const previousOpen = previousOpenRef.current;
		previousOpenRef.current = open;

		if (loading) return;
		if (!record) {
			setDraft(null);
			setBaseline(null);
			setInitializedRecordIdentity(null);
			return;
		}

		const identityChanged = initializedRecordIdentity !== recordIdentity;
		const reopened = open && !previousOpen;
		const shouldInitialize = identityChanged || reopened;
		if (!shouldInitialize) return;

		const nextDraft = createDetailDraft(record);
		setDraft(nextDraft);
		setBaseline(nextDraft);
		setInitializedRecordIdentity(recordIdentity);
	}, [initializedRecordIdentity, loading, open, record, recordIdentity]);
	const flagFormRef = useRef<HTMLDivElement>(null);

	useScrollToElement(showFlagForm, flagFormRef);

	if (loading) {
		return (
			<div className="flex-1 px-5 py-12 text-sm text-espresso-50">
				Loading item details...
			</div>
		);
	}

	if (!record || !draft || !baseline) return null;

	const hasChanges =
		serializePlanningItemDetailDraft(draft) !==
		serializePlanningItemDetailDraft(baseline);
	const members = householdMembers ?? [];

	const updateDraft = <K extends keyof PlanningItemDetailDraft>(
		key: K,
		value: PlanningItemDetailDraft[K],
	) => {
		setDraft((current) => (current ? { ...current, [key]: value } : current));
	};

	const handleSave = async () => {
		const saved = await onSave(draft);
		if (saved) {
			setBaseline(draft);
		}
	};

	return (
		<>
			<PlanningItemDetailHeader itemType={draft.type} onClose={onClose} />
			<div className="flex-1 overflow-y-auto">
				<PlanningItemDetailBody
					content={{
						mode,
						record,
						draft,
						members,
						confidencePercent,
						actionError,
						saveMessage,
					}}
					flagForm={{
						open: showFlagForm,
						category: flagCategory,
						comment: flagComment,
						inflightAction,
						ref: flagFormRef,
					}}
					callbacks={{
						onDraftChange: updateDraft,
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
					hasChanges,
					showFlagForm,
					inflightAction,
				}}
				actions={{
					onSave: () => void handleSave(),
					onApprove: () => onApprove(draft, hasChanges),
					onDismissCandidate,
					onDeleteItem,
					onShowFlagFormChange,
				}}
			/>
		</>
	);
};
