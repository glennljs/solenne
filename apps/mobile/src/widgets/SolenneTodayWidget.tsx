import {
	Divider,
	HStack,
	Image,
	Link,
	Spacer,
	Text,
	VStack,
} from "@expo/ui/swift-ui";
import {
	containerBackground,
	font,
	foregroundStyle,
	frame,
	lineLimit,
	monospacedDigit,
	privacySensitive,
	widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

export type SolenneTodayWidgetRow = {
	kind: "event" | "due";
	title: string;
	timeLabel: string;
	overdue: boolean;
	mine: boolean;
	url: string;
};

export type SolenneTodayWidgetProps = {
	state: "ready" | "signedOut" | "stale";
	dateLabel: string;
	inboxCount: number;
	rows: SolenneTodayWidgetRow[];
	// Optional rather than nullable: props are persisted natively as a plist,
	// which rejects null values — absent keys are the only safe "no value".
	nextUp?: { timeLabel: string; title: string };
	extraCount: number;
};

const SolenneTodayWidgetView = (
	props: SolenneTodayWidgetProps,
	environment: WidgetEnvironment,
) => {
	"widget";
	// Brand tokens inlined because the widget function is extracted from the
	// app bundle and cannot reference module-level values.
	const cream = "#faf8f5";
	const espresso = "#1e1b15";
	const espresso50 = "#817765";
	const sage = "#5b7b5f";
	const overdueRed = "#a14545";
	const isSmall = environment.widgetFamily === "systemSmall";

	if (props.state !== "ready") {
		return (
			<VStack
				alignment="center"
				spacing={6}
				modifiers={[
					containerBackground(cream, "widget"),
					widgetURL("solenne://"),
				]}
			>
				<Image systemName="sun.horizon" size={20} color={sage} />
				<Text modifiers={[font({ size: 13 }), foregroundStyle(espresso50)]}>
					{props.state === "signedOut"
						? "Sign in to Solenne"
						: "Open Solenne to refresh"}
				</Text>
			</VStack>
		);
	}

	if (isSmall) {
		return (
			<VStack
				alignment="leading"
				spacing={4}
				modifiers={[
					containerBackground(cream, "widget"),
					widgetURL("solenne://inbox"),
				]}
			>
				<HStack spacing={4}>
					<Image systemName="sun.max.fill" size={10} color={sage} />
					<Text
						modifiers={[
							font({ size: 11, weight: "semibold", design: "serif" }),
							foregroundStyle(espresso),
						]}
					>
						Solenne
					</Text>
					<Spacer />
					{props.inboxCount > 0 ? (
						<HStack spacing={2}>
							<Image systemName="tray.fill" size={10} color={sage} />
							<Text
								modifiers={[
									font({ size: 11, weight: "bold" }),
									foregroundStyle(sage),
								]}
							>
								{`${props.inboxCount}`}
							</Text>
						</HStack>
					) : null}
				</HStack>
				<Spacer />
				{props.nextUp ? (
					<VStack alignment="leading" spacing={2}>
						<Text
							modifiers={[
								font({ size: 12, weight: "medium" }),
								monospacedDigit(),
								foregroundStyle(sage),
							]}
						>
							{props.nextUp.timeLabel}
						</Text>
						<Text
							modifiers={[
								font({ size: 14, weight: "semibold" }),
								foregroundStyle(espresso),
								lineLimit(2),
								privacySensitive(),
							]}
						>
							{props.nextUp.title}
						</Text>
					</VStack>
				) : (
					<Text modifiers={[font({ size: 13 }), foregroundStyle(espresso50)]}>
						Nothing scheduled ☀️
					</Text>
				)}
				{props.extraCount > 0 ? (
					<Text modifiers={[font({ size: 11 }), foregroundStyle(espresso50)]}>
						{`+${props.extraCount} more today`}
					</Text>
				) : null}
			</VStack>
		);
	}

	return (
		<VStack
			alignment="leading"
			spacing={6}
			modifiers={[
				containerBackground(cream, "widget"),
				widgetURL("solenne://inbox"),
			]}
		>
			<HStack spacing={5}>
				<Image systemName="sun.max.fill" size={11} color={sage} />
				<Text
					modifiers={[
						font({ size: 12, weight: "semibold", design: "serif" }),
						foregroundStyle(espresso),
					]}
				>
					Solenne
				</Text>
				<Text
					modifiers={[
						font({ size: 11, weight: "bold" }),
						foregroundStyle(espresso50),
					]}
				>
					{props.dateLabel}
				</Text>
				<Spacer />
				{props.inboxCount > 0 ? (
					<Link destination="solenne://inbox">
						<HStack spacing={3}>
							<Image systemName="tray.fill" size={10} color={sage} />
							<Text
								modifiers={[
									font({ size: 11, weight: "bold" }),
									foregroundStyle(sage),
								]}
							>
								{`Inbox ${props.inboxCount}`}
							</Text>
						</HStack>
					</Link>
				) : null}
			</HStack>
			<Divider />
			{props.rows.length === 0 ? (
				<VStack alignment="center" spacing={4}>
					<Spacer />
					<Text modifiers={[font({ size: 13 }), foregroundStyle(espresso50)]}>
						Nothing scheduled today ☀️
					</Text>
					<Spacer />
				</VStack>
			) : (
				<VStack alignment="leading" spacing={7}>
					{props.rows.map((row) => (
						<Link key={row.url + row.title} destination={row.url}>
							<HStack spacing={8}>
								<Text
									modifiers={[
										font({ size: 12, weight: "medium" }),
										monospacedDigit(),
										foregroundStyle(row.overdue ? overdueRed : espresso50),
										frame({ width: 58, alignment: "leading" }),
									]}
								>
									{row.timeLabel}
								</Text>
								<Text
									modifiers={[
										font({ size: 13 }),
										foregroundStyle(espresso),
										lineLimit(1),
										privacySensitive(),
									]}
								>
									{row.title}
								</Text>
								{row.mine ? (
									<Text
										modifiers={[
											font({ size: 10 }),
											foregroundStyle(espresso50),
										]}
									>
										you
									</Text>
								) : null}
								<Spacer />
							</HStack>
						</Link>
					))}
				</VStack>
			)}
			<Spacer />
		</VStack>
	);
};

export const SolenneTodayWidget = createWidget<SolenneTodayWidgetProps>(
	"SolenneToday",
	SolenneTodayWidgetView,
);
