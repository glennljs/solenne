import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	formatInviteRole,
	formatInviteTimestamp,
	type InviteRole,
} from "../../../lib/invites";

interface InvitePreviewCardProps {
	title: string;
	description: string;
	role?: InviteRole;
	householdName?: string;
	inviterName?: string;
	expiresAt?: number;
	tone?: "default" | "destructive";
}

export const InvitePreviewCard = ({
	title,
	description,
	role,
	householdName,
	inviterName,
	expiresAt,
	tone = "default",
}: InvitePreviewCardProps) => {
	const badgeVariant = tone === "destructive" ? "destructive" : "secondary";

	return (
		<Card
			className={
				tone === "destructive"
					? "gap-4 border-destructive/40 bg-destructive/5"
					: "gap-4 border-border/70 bg-muted/20"
			}
		>
			<CardHeader className="gap-3">
				<div className="flex items-center gap-2">
					<Badge variant={badgeVariant}>
						{tone === "destructive" ? "Invite issue" : "Invite preview"}
					</Badge>
					{role && <Badge variant="outline">{formatInviteRole(role)}</Badge>}
				</div>
				<div className="space-y-1">
					<CardTitle className="text-base">{title}</CardTitle>
					<CardDescription>{description}</CardDescription>
				</div>
			</CardHeader>
			{(householdName || inviterName || expiresAt) && (
				<CardContent className="grid gap-2 text-sm">
					{householdName && (
						<div className="flex items-center justify-between gap-3">
							<span className="text-muted-foreground">Household</span>
							<span className="font-medium">{householdName}</span>
						</div>
					)}
					{inviterName && (
						<div className="flex items-center justify-between gap-3">
							<span className="text-muted-foreground">Invited by</span>
							<span className="font-medium">{inviterName}</span>
						</div>
					)}
					{expiresAt && tone !== "destructive" && (
						<div className="flex items-center justify-between gap-3">
							<span className="text-muted-foreground">Expires</span>
							<span className="font-medium">
								{formatInviteTimestamp(expiresAt)}
							</span>
						</div>
					)}
				</CardContent>
			)}
		</Card>
	);
};
