import { useFeatureFlagEnabled } from "posthog-js/react";

export const FLAGS = {
	NEW_DASHBOARD: "new-dashboard",
} as const;

type FlagName = (typeof FLAGS)[keyof typeof FLAGS];

export function useFlag(flag: FlagName): boolean {
	return useFeatureFlagEnabled(flag) ?? false;
}
