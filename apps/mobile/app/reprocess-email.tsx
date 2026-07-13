import { EmailReprocessScreen } from "@/screens/emails/EmailReprocessScreen";

// Guided-reprocess guidance form, presented as a native form sheet
// (see the reprocess-email screen options in app/_layout.tsx) so the email
// detail stays visible behind it.
export default function ReprocessEmailRoute() {
	return <EmailReprocessScreen />;
}
