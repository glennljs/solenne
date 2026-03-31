import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";

function getInitials(name: string | undefined | null): string {
	if (!name) return "?";
	return name
		.trim()
		.split(/\s+/)
		.map((part) => part[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

export function HouseholdSection() {
	const household = useQuery(api.households.getCurrentHousehold);
	const currentUser = useQuery(api.users.getCurrentUser);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const updateName = useMutation(api.households.updateName);
	const removeMember = useMutation(api.household_members.removeMember);

	const [editingName, setEditingName] = useState(false);
	const [nameValue, setNameValue] = useState("");
	const [savingName, setSavingName] = useState(false);

	if (!household || !members || !currentUser) return null;

	const currentMembership = members.find((m) => m.member.userId === currentUser._id);
	const isOwner = currentMembership?.member.role === "owner";

	const handleEditName = () => {
		setNameValue(household.name);
		setEditingName(true);
	};

	const handleSaveName = async () => {
		if (!nameValue.trim()) return;
		setSavingName(true);
		try {
			await updateName({ householdId: household._id, name: nameValue });
			trackEvent("household_name_updated");
			setEditingName(false);
		} catch (err) {
			log.error("Household name update failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setSavingName(false);
		}
	};

	const handleRemoveMember = async (targetUserId: Id<"users">) => {
		try {
			await removeMember({ householdId: household._id, targetUserId });
			trackEvent("member_removed", { householdId: household._id });
		} catch (err) {
			log.error("Remove member failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		}
	};

	return (
		<section>
			<h2 className="text-lg font-medium mb-4">Household</h2>
			<div className="flex flex-col gap-6 max-w-sm">
				<div className="flex flex-col gap-1.5">
					<span className="text-sm font-medium">Name</span>
					{editingName ? (
						<div className="flex gap-2">
							<Input
								value={nameValue}
								onChange={(e) => setNameValue(e.target.value)}
								autoFocus
								onKeyDown={(e) => {
									if (e.key === "Enter") void handleSaveName();
									if (e.key === "Escape") setEditingName(false);
								}}
							/>
							<Button
								type="button"
								size="sm"
								onClick={() => void handleSaveName()}
								disabled={savingName}
							>
								{savingName ? "Saving…" : "Save"}
							</Button>
							<Button
								type="button"
								size="sm"
								variant="outline"
								onClick={() => setEditingName(false)}
							>
								Cancel
							</Button>
						</div>
					) : (
						<div className="flex items-center gap-2">
							<span className="text-sm">{household.name}</span>
							{isOwner && (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="h-6 px-2 text-xs"
									onClick={handleEditName}
								>
									Edit
								</Button>
							)}
						</div>
					)}
				</div>

				<div className="flex flex-col gap-2">
					<span className="text-sm font-medium">Members</span>
					{members.map(({ member, user }) => (
						<div key={member._id} className="flex items-center justify-between gap-3">
							<div className="flex items-center gap-2">
								<Avatar className="h-7 w-7">
									<AvatarFallback className="text-xs">
										{getInitials(user?.name)}
									</AvatarFallback>
								</Avatar>
								<span className="text-sm">
									{user?.name ?? user?.email ?? "Unknown"}
								</span>
								{member.role === "owner" && (
									<span className="text-xs text-muted-foreground">Owner</span>
								)}
							</div>
							{isOwner && member.userId !== currentUser._id && (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="h-6 px-2 text-xs text-destructive hover:text-destructive"
									onClick={() => void handleRemoveMember(member.userId)}
								>
									Remove
								</Button>
							)}
						</div>
					))}
				</div>
			</div>
		</section>
	);
}
