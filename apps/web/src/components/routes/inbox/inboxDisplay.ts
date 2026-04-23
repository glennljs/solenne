import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { formatItemDateLabel } from "@/lib/itemDates";
import { getItemTypeConfig, getItemTypeDotClass } from "@/lib/itemTypeConfig";

export const getConfig = getItemTypeConfig;

export const getDotClass = getItemTypeDotClass;

export const getCandidateDate = (candidate: CandidateReviewItemData) => {
	if (candidate.startAt !== undefined) {
		return formatItemDateLabel({
			startAt: candidate.startAt,
			endAt: candidate.endAt,
			allDay: candidate.allDay,
		});
	}
	if (candidate.dueAt !== undefined) {
		return formatItemDateLabel({
			dueAt: candidate.dueAt,
			allDay: candidate.allDay,
		});
	}
	if (candidate.allDay) return "All day";
	return null;
};
