import type { Id } from "../_generated/dataModel";

export type AssistantMemberForResolution = {
	userId: Id<"users">;
	userName?: string;
	userEmail?: string;
	isCurrentUser?: boolean;
};

export type AssistantOwnerResolution =
	| { kind: "one"; userId: Id<"users">; displayName: string }
	| { kind: "none" }
	| { kind: "ambiguous"; names: string[] };

export function normalizeAssistantLookupText(value: string) {
	return value
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.trim()
		.toLowerCase()
		.replace(/^["'`]+|["'`]+$/g, "")
		.replace(/[^a-z0-9@._+\-\s]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

export function assistantMemberDisplayName(
	member: AssistantMemberForResolution,
) {
	return (
		member.userName?.trim() ||
		member.userEmail?.trim() ||
		(member.isCurrentUser ? "you" : "Household member")
	);
}

function memberSearchNames(member: AssistantMemberForResolution) {
	return [member.userName, member.userEmail]
		.filter((value): value is string => typeof value === "string")
		.map(normalizeAssistantLookupText)
		.filter((value) => value.length > 0);
}

function visibleNames(members: AssistantMemberForResolution[]) {
	return members.slice(0, 5).map(assistantMemberDisplayName);
}

export function resolveAssistantMemberName(
	members: AssistantMemberForResolution[],
	currentUserId: Id<"users">,
	rawName: string,
): AssistantOwnerResolution {
	const normalized = normalizeAssistantLookupText(rawName);
	if (!normalized) return { kind: "none" };
	if (normalized === "me" || normalized === "myself") {
		const currentUser = members.find(
			(member) => member.userId === currentUserId,
		);
		return currentUser
			? {
					kind: "one",
					userId: currentUser.userId,
					displayName: assistantMemberDisplayName(currentUser),
				}
			: { kind: "none" };
	}

	const exactMatches = members.filter((member) =>
		memberSearchNames(member).some((name) => name === normalized),
	);
	if (exactMatches.length === 1) {
		return {
			kind: "one",
			userId: exactMatches[0].userId,
			displayName: assistantMemberDisplayName(exactMatches[0]),
		};
	}
	if (exactMatches.length > 1) {
		return { kind: "ambiguous", names: visibleNames(exactMatches) };
	}

	const firstNameMatches = members.filter((member) =>
		memberSearchNames(member).some((name) => name.split(" ")[0] === normalized),
	);
	if (firstNameMatches.length === 1) {
		return {
			kind: "one",
			userId: firstNameMatches[0].userId,
			displayName: assistantMemberDisplayName(firstNameMatches[0]),
		};
	}
	if (firstNameMatches.length > 1) {
		return { kind: "ambiguous", names: visibleNames(firstNameMatches) };
	}

	const containedMatches = members.filter((member) =>
		memberSearchNames(member).some((name) => name.includes(normalized)),
	);
	if (containedMatches.length === 1) {
		return {
			kind: "one",
			userId: containedMatches[0].userId,
			displayName: assistantMemberDisplayName(containedMatches[0]),
		};
	}
	if (containedMatches.length > 1) {
		return { kind: "ambiguous", names: visibleNames(containedMatches) };
	}

	return { kind: "none" };
}
