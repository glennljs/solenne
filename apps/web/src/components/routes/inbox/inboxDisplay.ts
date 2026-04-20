import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { formatItemDateLabel } from "@/lib/itemDates";
import { getItemTypeConfig, getItemTypeDotClass } from "@/lib/itemTypeConfig";

export const getConfig = getItemTypeConfig;

export const getDotClass = getItemTypeDotClass;

export const getCandidateDate = (candidate: CandidateReviewItemData) => {
	if (candidate.allDay) return "All day";
	if (candidate.startAt)
		return formatItemDateLabel({ startAt: candidate.startAt });
	if (candidate.dueAt) return formatItemDateLabel({ dueAt: candidate.dueAt });
	return null;
};
