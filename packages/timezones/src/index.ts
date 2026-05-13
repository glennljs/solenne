import { getTimeZones, timeZonesNames } from "@vvo/tzdb";

type TimezoneRecord = ReturnType<typeof getTimeZones>[number];

const formatOffset = (offsetMinutes: number): string => {
	const sign = offsetMinutes >= 0 ? "+" : "-";
	const absoluteMinutes = Math.abs(offsetMinutes);
	const hours = Math.floor(absoluteMinutes / 60).toString().padStart(2, "0");
	const minutes = (absoluteMinutes % 60).toString().padStart(2, "0");

	return `GMT${sign}${hours}:${minutes}`;
};

const getTimezonePlaceLabel = (timezone: string): string =>
	timezone.split("/").pop()?.replace(/_/g, " ") ?? timezone;

const LEGACY_TIMEZONE_ALIASES = new Map<string, string>([
	["Africa/Bujumbashi", "Africa/Bujumbura"],
]);

const TIMEZONE_RECORDS = getTimeZones({ includeUtc: true });
const TIMEZONE_RECORD_BY_NAME = new Map<string, TimezoneRecord>();

for (const record of TIMEZONE_RECORDS) {
	TIMEZONE_RECORD_BY_NAME.set(record.name, record);
	for (const alias of record.group) {
		TIMEZONE_RECORD_BY_NAME.set(alias, record);
	}
}

export const TIMEZONES = [
	"UTC",
	...timeZonesNames.filter((value) => value !== "UTC"),
];

export const formatTimezoneLabel = (timezone: string): string => {
	const place = getTimezonePlaceLabel(timezone);
	const offsetMinutes =
		TIMEZONE_RECORD_BY_NAME.get(
			LEGACY_TIMEZONE_ALIASES.get(timezone) ?? timezone,
		)?.currentTimeOffsetInMinutes;

	return typeof offsetMinutes === "number"
		? `${place} (${formatOffset(offsetMinutes)})`
		: place;
};
