import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";

import { api } from "@/convex/api";
import { mixColor, solenneColors } from "@/design/tokens";

import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";

type FlagKey =
	| "intro"
	| "checklist"
	| "tipApprove"
	| "tipCalendar"
	| "firstCandidateBanner";

type FlagSpec = {
	key: FlagKey;
	label: string;
};

const FLAGS: FlagSpec[] = [
	{ key: "intro", label: "Intro carousel" },
	{ key: "checklist", label: "Activation checklist" },
	{ key: "tipApprove", label: "Approve tip" },
	{ key: "tipCalendar", label: "Calendar tip" },
	{ key: "firstCandidateBanner", label: "First-candidate banner" },
];

const FIELD_BY_FLAG = {
	intro: "mobileIntroSeenAt",
	checklist: "activationChecklistDismissedAt",
	tipApprove: "mobileTipApproveSeenAt",
	tipCalendar: "mobileTipCalendarSeenAt",
	firstCandidateBanner: "firstCandidateBannerSeenAt",
} as const;

const formatTimestamp = (ts: number | undefined) => {
	if (ts === undefined) return "Not seen";
	const diffMs = Date.now() - ts;
	const minutes = Math.floor(diffMs / 60_000);
	if (minutes < 1) return "Seen · just now";
	if (minutes < 60) return `Seen · ${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `Seen · ${hours}h ago`;
	const days = Math.floor(hours / 24);
	return `Seen · ${days}d ago`;
};

export const DeveloperOnboardingPanel = () => {
	const router = useRouter();
	const user = useQuery(api.users.getCurrentUser);
	const setFlag = useMutation(api.users.setMobileOnboardingFlag);

	if (!user) return null;

	return (
		<SettingsGroup title="Developer · Onboarding">
			{FLAGS.map((flag) => {
				const fieldValue = user[FIELD_BY_FLAG[flag.key]] as number | undefined;
				const isSeen = fieldValue !== undefined;
				return (
					<SettingsRow
						key={flag.key}
						icon={isSeen ? "check-circle" : "circle"}
						iconBackground={
							isSeen
								? mixColor(solenneColors.sage, 0.16)
								: solenneColors.oatLight
						}
						iconColor={
							isSeen ? solenneColors.sageDark : solenneColors.espresso50
						}
						label={flag.label}
						value={isSeen ? "Mark unseen" : "Mark seen"}
						description={formatTimestamp(fieldValue)}
						onPress={() => {
							void setFlag({ flag: flag.key, seen: !isSeen });
						}}
					/>
				);
			})}
			<SettingsRow
				icon="play"
				iconBackground={mixColor(solenneColors.sage, 0.16)}
				iconColor={solenneColors.sageDark}
				label="Replay onboarding"
				description="Resets the intro and reopens onboarding (intro → household → forwarding → notifications)."
				onPress={() => {
					void setFlag({ flag: "intro", seen: false });
					router.push("/onboarding");
				}}
			/>
			<SettingsRow
				icon="mail"
				iconBackground={solenneColors.oatLight}
				iconColor={solenneColors.espresso}
				label="Open forwarding setup"
				description="Opens the standalone /forwarding route (web-only automation notice)."
				onPress={() => {
					router.push("/forwarding");
				}}
			/>
		</SettingsGroup>
	);
};
