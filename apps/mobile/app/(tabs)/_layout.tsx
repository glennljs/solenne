import { useQuery } from "convex/react";
import type { NativeTabsProps } from "expo-router/unstable-native-tabs";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import type { ComponentType, PropsWithChildren } from "react";
import { Platform } from "react-native";
import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { api } from "@/convex/api";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors } from "@/design/tokens";

const NativeTabsWithChildren = NativeTabs as ComponentType<
	PropsWithChildren<NativeTabsProps>
>;

// Pre-iOS-26 tab bars (no liquid glass) render fully transparent at the
// scroll edge unless we keep the standard appearance there; iOS 26 keeps
// its system glass treatment untouched.
const isLegacyIosTabBar =
	Platform.OS === "ios" &&
	Number.parseInt(String(Platform.Version), 10) < 26;

const getInboxBadgeLabel = (count: number | undefined) => {
	if (!count || count <= 0) return null;
	return count > 99 ? "99+" : String(count);
};

export default function TabsLayout() {
	return (
		<AuthenticatedRouteGate>
			<TabsContent />
		</AuthenticatedRouteGate>
	);
}

const TabsContent = () => {
	const household = useQuery(api.households.getCurrentHousehold);
	const inboxBadge = useQuery(
		api.inbox.getActionableBadgeCount,
		household ? { householdId: household._id } : "skip",
	);
	const inboxBadgeLabel = getInboxBadgeLabel(inboxBadge?.count);

	return (
		<NativeTabsWithChildren
			backgroundColor={
				isLegacyIosTabBar ? solenneColors.cream : solenneColors.surface
			}
			backBehavior="history"
			badgeBackgroundColor={solenneColors.sage}
			badgeTextColor={solenneColors.surface}
			blurEffect="systemMaterialLight"
			disableTransparentOnScrollEdge={isLegacyIosTabBar}
			iconColor={{
				default: solenneColors.espresso50,
				selected: solenneColors.sageDark,
			}}
			indicatorColor={mixColor(solenneColors.sage, 0.2)}
			labelStyle={{
				default: {
					color: solenneColors.espresso50,
					fontFamily: fontFamilies.bodyMedium,
					fontSize: 11,
				},
				selected: {
					color: solenneColors.sageDark,
					fontFamily: fontFamilies.bodyBold,
					fontSize: 11,
				},
			}}
			labelVisibilityMode="labeled"
			rippleColor={mixColor(solenneColors.sage, 0.14)}
			shadowColor={
				isLegacyIosTabBar
					? mixColor(solenneColors.stone, 0.7, solenneColors.cream)
					: solenneColors.oat
			}
			tintColor={solenneColors.sageDark}
			titlePositionAdjustment={
				isLegacyIosTabBar ? { vertical: 2 } : undefined
			}
		>
			<NativeTabs.Trigger name="inbox">
				<NativeTabs.Trigger.Icon
					md="inbox"
					sf={{ default: "tray", selected: "tray.fill" }}
				/>
				<NativeTabs.Trigger.Label>Inbox</NativeTabs.Trigger.Label>
				{inboxBadgeLabel ? (
					<NativeTabs.Trigger.Badge>{inboxBadgeLabel}</NativeTabs.Trigger.Badge>
				) : null}
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="calendar">
				<NativeTabs.Trigger.Icon
					md="calendar_month"
					sf={{ default: "calendar", selected: "calendar.badge.clock" }}
				/>
				<NativeTabs.Trigger.Label>Calendar</NativeTabs.Trigger.Label>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="emails">
				<NativeTabs.Trigger.Icon
					md="mail"
					sf={{ default: "envelope", selected: "envelope.fill" }}
				/>
				<NativeTabs.Trigger.Label>Emails</NativeTabs.Trigger.Label>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="settings">
				<NativeTabs.Trigger.Icon
					md="settings"
					sf={{ default: "gearshape", selected: "gearshape.fill" }}
				/>
				<NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
			</NativeTabs.Trigger>
		</NativeTabsWithChildren>
	);
};
