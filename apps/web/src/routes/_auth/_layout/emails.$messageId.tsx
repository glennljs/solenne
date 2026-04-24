import type { Id } from "@convex/_generated/dataModel";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { EmailDetailPage } from "../../../components/routes/emails/EmailDetailPage";

const searchSchema = z.object({
	highlight: z.string().optional(),
	from: z.enum(["inbox", "emails"]).optional(),
});

export const Route = createFileRoute("/_auth/_layout/emails/$messageId")({
	validateSearch: searchSchema,
	component: EmailDetailRoute,
});

function EmailDetailRoute() {
	const { messageId } = Route.useParams();
	const { highlight, from } = Route.useSearch();
	return (
		<EmailDetailPage
			messageId={messageId as Id<"messages">}
			highlight={highlight}
			from={from}
		/>
	);
}
