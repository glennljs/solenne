import { api } from "@convex/_generated/api";
import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { CalendarView } from "../../../components/routes/calendar/CalendarView";
import { LoadingScreen } from "../../../components/LoadingScreen";

export const Route = createFileRoute("/_auth/_layout/calendar")({
	component: CalendarPage,
});

function CalendarPage() {
	const household = useQuery(api.households.getCurrentHousehold);

	if (household === undefined) return <LoadingScreen />;
	if (household === null)
		return (
			<Navigate
				to="/onboarding"
				search={{
					step: undefined,
					tab: undefined,
					invite: undefined,
					inviteStatus: undefined,
				}}
				replace
			/>
		);

	return (
		<div className="px-5 md:px-8 py-6 md:py-7">
			<CalendarView householdId={household._id} />
		</div>
	);
}
