import { createFileRoute } from "@tanstack/react-router";
import { EmailListPage } from "../../../components/routes/emails/EmailListPage";
import { prefetchEmailListQueries } from "../../../lib/emailListPrefetch";

export const Route = createFileRoute("/_auth/_layout/emails/")({
	loader: ({ context: { queryClient } }) =>
		prefetchEmailListQueries(queryClient),
	component: EmailsIndexRoute,
});

function EmailsIndexRoute() {
	return <EmailListPage />;
}
