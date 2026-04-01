import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

type GmailSearchStatus = "connected" | "error" | undefined;
type GmailRouteTarget = "/dashboard" | "/settings";

type GmailConnectionBanner = {
	tone: "success" | "error";
	title: string;
	message: string;
};

function getErrorMessage(reason: string | undefined): string {
	switch (reason) {
		case "access_denied":
			return "Gmail connection was canceled.";
		case "missing_code_or_state":
			return "Gmail connection could not be completed. Please try again.";
		case "Invalid or expired Gmail OAuth state":
			return "Your Gmail connection link expired. Please try again.";
		case "Google did not return a refresh token":
			return "Google did not return permission to keep Gmail connected. Try again and accept the requested access.";
		case "This Gmail account is already connected to another household":
			return "That Gmail account is already connected to another Solenne household.";
		default:
			return "We couldn't connect Gmail. Please try again.";
	}
}

function buildBanner(
	status: GmailSearchStatus,
	reason: string | undefined,
): GmailConnectionBanner | null {
	if (status === "connected") {
		return {
			tone: "success",
			title: "Gmail connected",
			message:
				"Your Gmail account is connected. Solenne has started the initial inbox sync in the background.",
		};
	}

	if (status === "error") {
		return {
			tone: "error",
			title: "Gmail connection failed",
			message: getErrorMessage(reason),
		};
	}

	return null;
}

export const useGmailConnectionBanner = ({
	gmail,
	reason,
	to,
}: {
	gmail: GmailSearchStatus;
	reason: string | undefined;
	to: GmailRouteTarget;
}) => {
	const navigate = useNavigate();
	const [banner, setBanner] = useState<GmailConnectionBanner | null>(null);

	useEffect(() => {
		const nextBanner = buildBanner(gmail, reason);
		if (!nextBanner) return;

		setBanner(nextBanner);
		void navigate({
			to,
			search: {
				gmail: undefined,
				reason: undefined,
			},
			replace: true,
		});
	}, [gmail, navigate, reason, to]);

	return {
		banner,
		dismissBanner: () => setBanner(null),
	};
};
