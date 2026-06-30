import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { TRIAL_LENGTH_DAYS } from "@/lib/billingPlan";

type ReadOnlyBannerProps = {
	// Billing status from `getAccess`. "none" means the household never trialed;
	// any other inactive status (expired/canceled) means the trial was already
	// used, so we offer resubscription instead of a free trial that doesn't exist.
	status: string;
	// Number of forwarded emails stored while read-only and waiting to be
	// processed. When > 0 we lead with it as the conversion hook.
	withheldCount?: number;
};

// Persistent read-only signal for owners who skipped the onboarding paywall or
// whose trial lapsed. Keeps the offer in front of the user and routes to the
// billing settings screen, where the full purchase flow lives. Only rendered
// when billing is enforced and the household isn't entitled (see InboxScreen).
export const ReadOnlyBanner = ({
	status,
	withheldCount,
}: ReadOnlyBannerProps) => {
	const router = useRouter();
	const neverTrialed = status === "none";
	const action = neverTrialed ? "Start your free trial" : "Resubscribe";
	const hasWaiting = (withheldCount ?? 0) > 0;
	const countLabel =
		(withheldCount ?? 0) > 99 ? "99+" : String(withheldCount ?? 0);
	return (
		<View className="rounded-xl border border-oat bg-oat-light px-4 py-3 gap-2">
			<View className="flex-row items-center gap-2">
				<Feather name="lock" size={15} color={solenneColors.espresso50} />
				<Text className="text-espresso font-body-bold text-[14px] leading-[19px]">
					{hasWaiting
						? `${countLabel} ${
								withheldCount === 1 ? "email is" : "emails are"
							} waiting`
						: "Read-only mode"}
				</Text>
			</View>
			<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
				{`${action} to let Solenne turn forwarded emails into reminders, events, and tasks for your household.`}
			</Text>
			<Button
				size="sm"
				onPress={() => {
					trackEvent("read_only_banner_cta_clicked", { surface: "ios" });
					router.push("/settings/billing");
				}}
			>
				{neverTrialed
					? `Start ${TRIAL_LENGTH_DAYS}-day free trial`
					: "Resubscribe"}
			</Button>
		</View>
	);
};
