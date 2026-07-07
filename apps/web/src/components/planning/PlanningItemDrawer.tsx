import { api } from "@convex/_generated/api";
import { Sheet } from "@solenne/ui";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { PlanningItemDrawerSession } from "./PlanningItemDrawerSession";
import {
	createRecordFromCandidate,
	createRecordFromDraft,
	createRecordFromItem,
	type ItemDrawerData,
	type ItemSeriesInfo,
	type PlanningItemDrawerProps,
	seriesInfoToRecurrenceRule,
} from "./planningItemDrawerShared";

export const PlanningItemDrawer = ({
	mode,
	open,
	onOpenChange,
	onViewFullEmail,
	source = "inbox",
	candidate = null,
	itemId = null,
	householdId,
	initialValues,
}: PlanningItemDrawerProps) => {
	const [sessionId, setSessionId] = useState(0);
	const previousOpenRef = useRef(open);
	const item = useQuery(
		api.items.getById,
		mode === "item" && itemId ? { itemId } : "skip",
	) as ItemDrawerData | null | undefined;
	const seriesInfo = useQuery(
		api.item_series.getForItem,
		mode === "item" && itemId ? { itemId } : "skip",
	) as ItemSeriesInfo | null | undefined;

	const record = useMemo(() => {
		if (mode === "create") return createRecordFromDraft(initialValues);
		if (candidate) return createRecordFromCandidate(candidate);
		const itemRecord = createRecordFromItem(item);
		if (!itemRecord || !seriesInfo) return itemRecord;
		return {
			...itemRecord,
			recurrence: seriesInfoToRecurrenceRule(seriesInfo),
		};
	}, [candidate, initialValues, item, mode, seriesInfo]);
	const recordIdentity = useMemo(() => {
		if (mode === "create") {
			return `create:${JSON.stringify(initialValues ?? null)}`;
		}
		if (mode === "candidate") {
			return candidate ? `candidate:${candidate._id}` : null;
		}
		// Series membership is part of the identity so the form re-seeds with
		// the recurrence prefill once getForItem resolves.
		return itemId ? `item:${itemId}:${seriesInfo ? "series" : "single"}` : null;
	}, [candidate, initialValues, itemId, mode, seriesInfo]);

	useLayoutEffect(() => {
		const previousOpen = previousOpenRef.current;
		previousOpenRef.current = open;
		if (open && !previousOpen) {
			setSessionId((current) => current + 1);
		}
	}, [open]);

	useEffect(() => {
		if (mode === "item" && open && itemId && item === null) {
			onOpenChange(false);
		}
	}, [item, itemId, mode, onOpenChange, open]);

	if (
		(mode === "candidate" && candidate === null) ||
		(mode === "item" && itemId === null) ||
		(mode === "create" && householdId === undefined)
	) {
		return null;
	}

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			{recordIdentity ? (
				<PlanningItemDrawerSession
					key={`${recordIdentity}:${sessionId}`}
					mode={mode}
					candidate={candidate}
					item={item}
					itemId={itemId}
					householdId={householdId}
					source={source}
					record={record}
					seriesInfo={seriesInfo}
					recordIdentity={recordIdentity}
					open={open}
					onOpenChange={onOpenChange}
					onViewFullEmail={onViewFullEmail}
				/>
			) : null}
		</Sheet>
	);
};
