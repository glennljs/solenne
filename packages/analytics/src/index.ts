export type AnalyticsEvents = {
	user_signed_in: {
		method?: "apple" | "google" | "password" | "email_verification";
	};
	user_signed_up: {
		method?: "apple" | "password" | "google";
		verificationRequired?: boolean;
	};
	user_signed_out: Record<string, never>;
	google_auth_started: { flow: "sign_in" | "sign_up" };
	apple_auth_started: { flow: "sign_in" | "sign_up" };
	auth_failed: {
		flow:
			| "apple_sign_in"
			| "apple_sign_up"
			| "email_verification"
			| "google_sign_in"
			| "google_sign_up"
			| "password_sign_in"
			| "password_sign_up"
			| "verification_resend";
		source: "password_form" | "verify_email_route";
	};
	verification_email_resent: { source: "password_form" | "verify_email_route" };
	email_verification_completed: { destination: "inbox" | "onboarding" };
	email_verification_failed: { source: "verify_email_route" };
	password_recovery_requested: {
		surface: "web" | "mobile";
		source: "initial" | "resend";
	};
	password_recovery_completed: {
		surface: "web" | "mobile";
		destination: "inbox" | "onboarding";
	};
	password_recovery_failed: {
		surface: "web" | "mobile";
		stage: "verification" | "completion";
	};
	password_change_completed: { surface: "web" | "mobile" };
	password_change_failed: {
		surface: "web" | "mobile";
		stage: "reauth" | "update";
	};
	invite_redirect_processed: {
		outcome:
			| "accepted"
			| "error"
			| "expired"
			| "missing"
			| "pending"
			| "revoked";
		authenticated: boolean;
	};
	household_created: { householdId: string };
	household_name_updated: Record<string, never>;
	household_timezone_updated: Record<string, never>;
	household_date_format_updated: Record<string, never>;
	invite_sent: { householdId: string };
	invite_resent: { householdId: string };
	invite_revoked: { householdId: string };
	invite_accepted: { householdId: string };
	onboarding_household_viewed: { tab: "create" | "join" };
	household_create_submitted: Record<string, never>;
	household_create_failed: { message: string };
	household_join_submitted: Record<string, never>;
	household_join_failed: { message: string };
	mobile_onboarding_completed: Record<string, never>;
	forwarding_filter_onboarding_viewed: Record<string, never>;
	forwarding_filter_address_copied: Record<string, never>;
	forwarding_filter_verification_surfaced: Record<string, never>;
	forwarding_filter_onboarding_confirmed: Record<string, never>;
	forwarding_filter_onboarding_skipped: Record<string, never>;
	// v2 onboarding live preview. Fired once per distinct state the user sees
	// on the forwarding step; candidateCount only accompanies "ready". Never
	// include subject, sender, or message ids.
	forwarding_preview_state_reached: {
		state: "waiting" | "processing" | "ready" | "noResult" | "failed";
		candidateCount?: number;
	};
	forwarding_web_setup_opened: { source: "settings" };
	notifications_onboarding_viewed: Record<string, never>;
	notifications_onboarding_enabled: {
		source?: "onboarding" | "checklist";
	};
	notifications_onboarding_skipped: Record<string, never>;
	onboarding_paywall_viewed: { surface: "web" | "ios" };
	onboarding_paywall_skipped: { surface: "web" | "ios" };
	read_only_banner_cta_clicked: { surface: "web" | "ios" };
	billing_write_blocked: {
		surface: "web" | "ios";
		action: string;
		reason: "trial_not_started" | "trial_ended" | "subscription_inactive";
		role: "owner" | "member";
	};
	billing_write_prompt_cta_clicked: {
		surface: "web" | "ios";
		reason: "trial_not_started" | "trial_ended" | "subscription_inactive";
	};
	onboarding_tab_selected: { tab: "create" | "join" };
	email_setup_option_selected: {
		option: "advanced" | "simple";
		source: "chooser" | "switch";
	};
	forwarding_address_copied: {
		kind: "address" | "confirmation_code";
		source: "onboarding_advanced" | "onboarding_simple" | "settings" | "inbox";
	};
	gmail_setup_opened: {
		source: "onboarding_advanced" | "settings" | "emails_empty";
	};
	forwarding_contact_saved: { source: string };
	gmail_verification_check_requested: Record<string, never>;
	gmail_confirmation_link_opened: Record<string, never>;
	member_removed: { householdId: string };
	profile_updated: Record<string, never>;
	account_deleted: Record<string, never>;
	account_deletion_scheduled: { deletionAt: number };
	account_deletion_canceled: Record<string, never>;
	settings_viewed: {
		tab:
			| "account"
			| "billing"
			| "notifications"
			| "connected"
			| "household"
			| "help";
	};
	billing_checkout_opened: {
		surface: "web" | "ios";
		source: "settings" | "onboarding" | "approval";
		plan: "household" | "comp" | "none";
		status: "trialing" | "active" | "in_grace" | "expired" | "canceled" | "none";
		period?: "monthly" | "annual";
	};
	billing_checkout_completed: {
		surface: "web" | "ios";
		source: "settings" | "onboarding" | "approval";
		period?: "monthly" | "annual";
		resultingStatus:
			| "trialing"
			| "active"
			| "in_grace"
			| "expired"
			| "canceled"
			| "none";
	};
	billing_checkout_canceled: {
		surface: "web" | "ios";
		source: "settings" | "onboarding" | "approval";
	};
	billing_checkout_failed: {
		surface: "web" | "ios";
		source: "settings" | "onboarding" | "approval";
		error?: string;
	};
	billing_restore_started: { surface: "ios"; source: "settings" };
	billing_restore_completed: {
		surface: "ios";
		source: "settings";
		entitlementActive: boolean;
		outcome?: "restored" | "none_found";
	};
	billing_restore_failed: {
		surface: "ios";
		source: "settings";
		error?: string;
		outcome?: "linked_elsewhere" | "failed";
	};
	billing_manage_opened: { surface: "web" | "ios"; source: "settings" };
	billing_support_clicked: { surface: "web"; source: "settings" };
	billing_pricing_note_clicked: {
		surface: "web" | "ios";
		source: "settings" | "onboarding";
	};
	page_viewed: { path: string; title?: string };
	inbox_candidate_filter_changed: { filter: string };
	inbox_candidate_opened: { itemType: string };
	inbox_candidate_approved: { itemType: string };
	inbox_candidate_dismissed: { itemType: string };
	inbox_manual_create_opened: { source: "header" };
	inbox_item_opened: { source: "calendar" | "inbox" };
	inbox_item_status_changed: {
		source: "drawer" | "quick_action";
		status: "active" | "done";
	};
	inbox_item_snoozed: { preset: "tomorrow" | "nextWeek" };
	inbox_assignee_filter_changed: { value: "mine" | "everyone" | "user" };
	calendar_assignee_filter_changed: { value: "mine" | "everyone" | "user" };
	// Kid ids are household data; only report all-vs-specific.
	inbox_kid_filter_changed: { value: "all" | "kid" };
	calendar_kid_filter_changed: { value: "all" | "kid" };
	kid_created: Record<string, never>;
	kid_updated: {
		action: "rename" | "aliases" | "color" | "archive" | "unarchive";
	};
	candidate_kid_changed: { cleared: boolean };
	item_created: { source: "calendar" | "inbox" };
	item_updated: { source: "drawer" };
	item_dismissed: { source: "drawer" };
	item_flagged: { source: "drawer" };
	missed_extraction_feedback_submitted: { hasComment: boolean };
	// Guided email reprocessing. Never include guidance text, subject, sender,
	// body content, or message ids in these payloads.
	email_reprocess_started: {
		surface: "web" | "mobile";
		hasGuidance: boolean;
	};
	email_reprocess_completed: {
		surface: "web" | "mobile";
		outcome:
			| "new_items"
			| "no_new_items"
			| "already_processing"
			| "rate_limited"
			| "blocked"
			| "error";
		newCandidateCount: number;
	};
	calendar_view_changed: { view: "month" | "week" | "day" };
	calendar_range_navigated: {
		direction: "next" | "previous";
		view: "month" | "week" | "day";
		method?: "buttons" | "swipe";
	};
	calendar_create_started: { source: "toolbar" | "calendar_cell" | "fab" };
	calendar_item_opened: { view: "month" | "week" | "day" };
	candidate_view_full_email_clicked: {
		mode: "candidate" | "item" | "create";
	};
	beta_feedback_prompt_shown: Record<string, never>;
	beta_feedback_prompt_dismissed: { reason: "snoozed" | "closed" };
	beta_feedback_submitted: { rating: number; hasComment: boolean };
	product_tour_started: { trigger: "auto" | "manual" };
	product_tour_step_viewed: { stepId: string; stepIndex: number };
	product_tour_completed: Record<string, never>;
	product_tour_skipped: { atStepIndex: number };
	inbox_empty_state_viewed: { hasReceivedEmail?: boolean };
	inbox_first_candidate_banner_shown: Record<string, never>;
	inbox_first_candidate_banner_dismissed: Record<string, never>;
	mobile_intro_started: Record<string, never>;
	mobile_intro_step_viewed: { stepIndex: number };
	mobile_intro_completed: { atStepIndex: number };
	mobile_intro_skipped: { atStepIndex: number };
	activation_checklist_step_completed: {
		step:
			| "forwarding"
			| "first_email"
			| "first_approval"
			| "notifications"
			| "invite";
	};
	activation_checklist_dismissed: { completedCount: number };
	mobile_tip_shown: { tip: "approve" | "calendar" };
	mobile_tip_dismissed: { tip: "approve" | "calendar" };
	// "Ask" conversational assistant (mobile).
	ask_opened: { source: "inbox" | "calendar" };
	ask_message_sent: { via: "composer" | "suggestion" };
	ask_chat_capped: Record<string, never>;
	ask_chat_cleared: Record<string, never>;
	ask_manual_create_opened: { source: "header" | "fab_longpress" };
	ask_proposal_confirmed: {
		kind:
			| "createItems"
			| "updateItem"
			| "setStatus"
			| "assign"
			| "dismiss"
			| "bulkItemAction"
			| "restoreItems";
	};
	ask_proposal_rejected: {
		kind:
			| "createItems"
			| "updateItem"
			| "setStatus"
			| "assign"
			| "dismiss"
			| "bulkItemAction"
			| "restoreItems";
	};
	// Mobile app-rating funnel. The native prompt is OS-throttled and reports no
	// result, so these only capture our side of the interaction, not whether the
	// dialog showed or the user rated.
	rating_prompt_requested: { surface: "ios" };
	rating_prompt_unavailable: { surface: "ios" };
	rating_settings_rate_tapped: { surface: "ios" };
};

export type AnalyticsEventName = keyof AnalyticsEvents;
export type AnalyticsProperties<T extends AnalyticsEventName> = AnalyticsEvents[T];
