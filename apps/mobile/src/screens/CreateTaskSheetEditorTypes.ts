import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/api";

export type CreateTaskSheetHousehold =
	| FunctionReturnType<typeof api.households.getCurrentHousehold>
	| undefined;

export type CreateTaskSheetMembers =
	| FunctionReturnType<typeof api.household_members.getMembersWithUsers>
	| undefined;
