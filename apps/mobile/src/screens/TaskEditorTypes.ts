import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/api";

export type TaskHousehold =
	| FunctionReturnType<typeof api.households.getCurrentHousehold>
	| undefined;

export type TaskMembers =
	| FunctionReturnType<typeof api.household_members.getMembersWithUsers>
	| undefined;
