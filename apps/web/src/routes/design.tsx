import {
	AssigneeChip,
	Badge,
	Button,
	Card,
	EmptyState,
	Input,
	Label,
	PageHeader,
	PageShell,
	ReviewListRow,
	SectionHeader,
	StatusPill,
	Textarea,
	TypeBadge,
} from "@solenne/ui";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { ArrowRight, Bell, Calendar, Settings } from "lucide-react";

export const Route = createFileRoute("/design")({
	component: DesignSystemPage,
});

function DesignSystemPage() {
	if (!import.meta.env.DEV) {
		return <Navigate replace to="/" />;
	}

	return (
		<PageShell>
			<PageHeader
				description="Development-only gallery for the first `@solenne/ui` primitives and recipes."
				eyebrow="Design System"
				title="Web UI Foundation"
			/>

			<div className="su-grid" data-columns="2">
				<Card padding="lg">
					<SectionHeader title="Buttons" />
					<div className="su-stack">
						<div className="flex flex-wrap gap-3">
							<Button>Primary</Button>
							<Button variant="secondary">Secondary</Button>
							<Button variant="outline">Outline</Button>
							<Button variant="ghost">Ghost</Button>
							<Button variant="muted">Muted</Button>
							<Button variant="accent">Accent</Button>
							<Button variant="danger">Danger</Button>
							<Button variant="dangerGhost">Danger Ghost</Button>
						</div>
						<div className="flex flex-wrap gap-3">
							<Button size="sm">
								<Calendar size={16} />
								Small
							</Button>
							<Button size="md">
								<Settings size={16} />
								Medium
							</Button>
							<Button size="lg">
								Large
								<ArrowRight size={16} />
							</Button>
						</div>
					</div>
				</Card>

				<Card padding="lg">
					<SectionHeader title="Inputs" />
					<div className="su-stack">
						<div>
							<Label htmlFor="design-email">Email</Label>
							<Input id="design-email" placeholder="you@example.com" />
						</div>
						<div>
							<Label htmlFor="design-notes">Notes</Label>
							<Textarea
								id="design-notes"
								placeholder="Forwarding setup steps and household notes."
							/>
						</div>
					</div>
				</Card>

				<Card padding="lg">
					<SectionHeader title="Badges and Pills" />
					<div className="su-stack">
						<div className="flex flex-wrap gap-2">
							<Badge>Neutral</Badge>
							<Badge tone="success">Success</Badge>
							<Badge tone="warning">Warning</Badge>
							<Badge tone="danger">Danger</Badge>
						</div>
						<div className="flex flex-wrap gap-2">
							<StatusPill tone="neutral">Neutral</StatusPill>
							<StatusPill tone="success">Wired</StatusPill>
							<StatusPill tone="warning">Gated</StatusPill>
							<StatusPill tone="danger">Deferred</StatusPill>
						</div>
						<div className="flex flex-wrap gap-2">
							<TypeBadge itemType="task" />
							<TypeBadge itemType="event" />
							<TypeBadge itemType="deadline" />
							<TypeBadge itemType="payment" />
							<TypeBadge itemType="form" />
							<TypeBadge itemType="pickup" />
							<TypeBadge itemType="bring" />
							<TypeBadge itemType="fyi" />
							<TypeBadge itemType="other" />
						</div>
					</div>
				</Card>

				<Card padding="lg">
					<SectionHeader title="Recipes" />
					<div className="su-stack">
						<AssigneeChip initials="SL" label="Sarah Lee" />
						<ReviewListRow
							leading={<TypeBadge itemType="form" />}
							meta="Permission form due tomorrow. Review queue item powered by live migration recipes."
							title="Permission form due"
							trailing={
								<Button size="sm" variant="ghost">
									<Bell size={14} />
									Notify
								</Button>
							}
						/>
					</div>
				</Card>
			</div>

			<Card padding="lg" style={{ marginTop: "2rem" }}>
				<EmptyState
					description="Future iterations should extend this route as the visual regression anchor for `@solenne/ui`."
					title="Foundation Landed"
					actions={
						<div className="flex justify-center">
							<Button variant="secondary">Continue Migration</Button>
						</div>
					}
				/>
			</Card>
		</PageShell>
	);
}
