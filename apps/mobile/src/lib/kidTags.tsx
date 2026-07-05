import type { Id } from "@convex/_generated/dataModel";
import { getKidColorHex } from "@solenne/constants";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { createContext, type ReactNode, useContext, useMemo } from "react";

import { api } from "@/convex/api";

export type HouseholdKidRow = FunctionReturnType<typeof api.kids.list>[number];

export type KidTag = {
	_id: Id<"kids">;
	name: string;
	colorHex: string;
	archived: boolean;
};

export type KidTagsValue = {
	// Active kids, creation order — the picker/filter option list.
	kids: KidTag[];
	// All kids including archived, so historical items keep resolving.
	kidById: ReadonlyMap<string, KidTag>;
	hasKids: boolean;
	// ≥2 active kids: color-coding and filtering carry disambiguation value.
	// Single-kid households keep tagging (it feeds handoff/digests) but rows
	// de-emphasize the chip and the calendar skips per-kid coloring.
	multiKid: boolean;
};

const EMPTY_KID_TAGS: KidTagsValue = {
	kids: [],
	kidById: new Map(),
	hasKids: false,
	multiKid: false,
};

const KidTagsContext = createContext<KidTagsValue>(EMPTY_KID_TAGS);

export const useKidTags = () => useContext(KidTagsContext);

export const toKidTag = (kid: HouseholdKidRow): KidTag => ({
	_id: kid._id,
	name: kid.name,
	colorHex: getKidColorHex(kid.color),
	archived: kid.archivedAt !== undefined,
});

export const buildKidTagsValue = (
	rows: HouseholdKidRow[] | undefined,
): KidTagsValue => {
	if (!rows || rows.length === 0) return EMPTY_KID_TAGS;
	const all = rows.map(toKidTag);
	const active = all.filter((kid) => !kid.archived);
	return {
		kids: active,
		kidById: new Map(all.map((kid) => [kid._id, kid])),
		hasKids: active.length > 0,
		multiKid: active.length >= 2,
	};
};

export const useHouseholdKidTagsValue = (
	householdId: Id<"households"> | undefined,
): KidTagsValue => {
	const rows = useQuery(
		api.kids.list,
		householdId ? { householdId, includeArchived: true } : "skip",
	);
	return useMemo(() => buildKidTagsValue(rows), [rows]);
};

// For screens that also need the value themselves (e.g. to filter their lists).
export const KidTagsValueProvider = ({
	value,
	children,
}: {
	value: KidTagsValue;
	children: ReactNode;
}) => (
	<KidTagsContext.Provider value={value}>{children}</KidTagsContext.Provider>
);

export const KidTagsProvider = ({
	householdId,
	children,
}: {
	householdId: Id<"households"> | undefined;
	children: ReactNode;
}) => {
	const value = useHouseholdKidTagsValue(householdId);
	return (
		<KidTagsContext.Provider value={value}>{children}</KidTagsContext.Provider>
	);
};

export const kidFirstName = (name: string) =>
	name.trim().split(/\s+/)[0] ?? name;
