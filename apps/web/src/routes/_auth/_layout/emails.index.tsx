import { createFileRoute } from "@tanstack/react-router";
import { EmailListPage } from "../../../components/routes/emails/EmailListPage";

export const Route = createFileRoute("/_auth/_layout/emails/")({
	component: EmailsIndexRoute,
});

function EmailsIndexRoute() {
	return <EmailListPage />;
}
