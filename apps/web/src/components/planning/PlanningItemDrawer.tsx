import { api } from "@convex/_generated/api";
import { useQuery } from "convex/react";
import { useEffect, useMemo } from "react";
import { Sheet } from "@/components/ui/sheet";
import { PlanningItemDrawerSession } from "./PlanningItemDrawerSession";
import {
	createRecordFromCandidate,
	createRecordFromDraft,
	createRecordFromItem,
	type ItemDrawerData,
	type PlanningItemDrawerProps,
} from "./planningItemDrawerShared";

export const PlanningItemDrawer = ({
	mode,
	open,
	onOpenChange,
	candidate = null,
	itemId = null,
	householdId,
	initialValues,
}: PlanningItemDrawerProps) => {
	const item = useQuery(
		api.items.getById,
		mode === "item" && itemId ? { itemId } : "skip",
	) as ItemDrawerData | null | undefined;

	const record = useMemo(() => {
		if (mode === "create") return createRecordFromDraft(initialValues);
		if (candidate) return createRecordFromCandidate(candidate);
		return createRecordFromItem(item);
	}, [candidate, initialValues, item, mode]);
	const recordIdentity = useMemo(() => {
		if (mode === "create") {
			return `create:${JSON.stringify(initialValues ?? null)}`;
		}
		if (mode === "candidate") {
			return candidate ? `candidate:${candidate._id}` : null;
		}
		return itemId ? `item:${itemId}` : null;
	}, [candidate, initialValues, itemId, mode]);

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
			{open && recordIdentity ? (
				<PlanningItemDrawerSession
					key={recordIdentity}
					mode={mode}
					candidate={candidate}
					item={item}
					itemId={itemId}
					householdId={householdId}
					record={record}
					recordIdentity={recordIdentity}
					onOpenChange={onOpenChange}
				/>
			) : null}
		</Sheet>
	);
};
