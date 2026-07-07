/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as account_deletion_actions from "../account_deletion_actions.js";
import type * as ai_usage from "../ai_usage.js";
import type * as app_version_policy from "../app_version_policy.js";
import type * as assistant from "../assistant.js";
import type * as attachment_actions from "../attachment_actions.js";
import type * as attachment_extractions from "../attachment_extractions.js";
import type * as auth from "../auth.js";
import type * as betaFeedback from "../betaFeedback.js";
import type * as billing from "../billing.js";
import type * as billing_acceptance from "../billing_acceptance.js";
import type * as billing_metrics from "../billing_metrics.js";
import type * as billing_portal from "../billing_portal.js";
import type * as crons from "../crons.js";
import type * as debug_ingestion_actions from "../debug_ingestion_actions.js";
import type * as email from "../email.js";
import type * as email_usage from "../email_usage.js";
import type * as forwarding from "../forwarding.js";
import type * as household_members from "../household_members.js";
import type * as households from "../households.js";
import type * as http from "../http.js";
import type * as image_usage from "../image_usage.js";
import type * as inbox from "../inbox.js";
import type * as ingestion from "../ingestion.js";
import type * as ingestion_actions from "../ingestion_actions.js";
import type * as invites from "../invites.js";
import type * as item_series from "../item_series.js";
import type * as items from "../items.js";
import type * as kids from "../kids.js";
import type * as lib_account_deletion from "../lib/account_deletion.js";
import type * as lib_actionability from "../lib/actionability.js";
import type * as lib_actionableCounts from "../lib/actionableCounts.js";
import type * as lib_ai_provider from "../lib/ai_provider.js";
import type * as lib_app_version_policy from "../lib/app_version_policy.js";
import type * as lib_appleAuth from "../lib/appleAuth.js";
import type * as lib_appleNativeAuth from "../lib/appleNativeAuth.js";
import type * as lib_assistant_agent from "../lib/assistant_agent.js";
import type * as lib_assistant_member_resolution from "../lib/assistant_member_resolution.js";
import type * as lib_assistant_proposals from "../lib/assistant_proposals.js";
import type * as lib_assistant_shared from "../lib/assistant_shared.js";
import type * as lib_assistant_tools from "../lib/assistant_tools.js";
import type * as lib_billing_plans from "../lib/billing_plans.js";
import type * as lib_editable_planning_record from "../lib/editable_planning_record.js";
import type * as lib_email_addresses from "../lib/email_addresses.js";
import type * as lib_email_config from "../lib/email_config.js";
import type * as lib_email_extraction from "../lib/email_extraction.js";
import type * as lib_email_extraction_node from "../lib/email_extraction_node.js";
import type * as lib_email_timing from "../lib/email_timing.js";
import type * as lib_gmail_forwarding_verification from "../lib/gmail_forwarding_verification.js";
import type * as lib_googleAuth from "../lib/googleAuth.js";
import type * as lib_helpers from "../lib/helpers.js";
import type * as lib_householdMemberProfiles from "../lib/householdMemberProfiles.js";
import type * as lib_html from "../lib/html.js";
import type * as lib_inbound_recursion_guard from "../lib/inbound_recursion_guard.js";
import type * as lib_itemDates from "../lib/itemDates.js";
import type * as lib_itemVisibility from "../lib/itemVisibility.js";
import type * as lib_item_fields from "../lib/item_fields.js";
import type * as lib_item_read_model from "../lib/item_read_model.js";
import type * as lib_item_series_apply from "../lib/item_series_apply.js";
import type * as lib_kids from "../lib/kids.js";
import type * as lib_llm_analytics from "../lib/llm_analytics.js";
import type * as lib_localDay from "../lib/localDay.js";
import type * as lib_notification_email_templates from "../lib/notification_email_templates.js";
import type * as lib_resend_inbound_payload from "../lib/resend_inbound_payload.js";
import type * as lib_review_queue from "../lib/review_queue.js";
import type * as lib_stripe_billing from "../lib/stripe_billing.js";
import type * as lib_waitlistAggregate from "../lib/waitlistAggregate.js";
import type * as meta_conversions from "../meta_conversions.js";
import type * as meta_conversions_internal from "../meta_conversions_internal.js";
import type * as migrations from "../migrations.js";
import type * as notifications from "../notifications.js";
import type * as onboarding from "../onboarding.js";
import type * as owner_alerts from "../owner_alerts.js";
import type * as quickcreate from "../quickcreate.js";
import type * as resend_actions from "../resend_actions.js";
import type * as resend_http from "../resend_http.js";
import type * as revenuecat_http from "../revenuecat_http.js";
import type * as seed from "../seed.js";
import type * as users from "../users.js";
import type * as waitlist from "../waitlist.js";
import type * as widget from "../widget.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account_deletion_actions: typeof account_deletion_actions;
  ai_usage: typeof ai_usage;
  app_version_policy: typeof app_version_policy;
  assistant: typeof assistant;
  attachment_actions: typeof attachment_actions;
  attachment_extractions: typeof attachment_extractions;
  auth: typeof auth;
  betaFeedback: typeof betaFeedback;
  billing: typeof billing;
  billing_acceptance: typeof billing_acceptance;
  billing_metrics: typeof billing_metrics;
  billing_portal: typeof billing_portal;
  crons: typeof crons;
  debug_ingestion_actions: typeof debug_ingestion_actions;
  email: typeof email;
  email_usage: typeof email_usage;
  forwarding: typeof forwarding;
  household_members: typeof household_members;
  households: typeof households;
  http: typeof http;
  image_usage: typeof image_usage;
  inbox: typeof inbox;
  ingestion: typeof ingestion;
  ingestion_actions: typeof ingestion_actions;
  invites: typeof invites;
  item_series: typeof item_series;
  items: typeof items;
  kids: typeof kids;
  "lib/account_deletion": typeof lib_account_deletion;
  "lib/actionability": typeof lib_actionability;
  "lib/actionableCounts": typeof lib_actionableCounts;
  "lib/ai_provider": typeof lib_ai_provider;
  "lib/app_version_policy": typeof lib_app_version_policy;
  "lib/appleAuth": typeof lib_appleAuth;
  "lib/appleNativeAuth": typeof lib_appleNativeAuth;
  "lib/assistant_agent": typeof lib_assistant_agent;
  "lib/assistant_member_resolution": typeof lib_assistant_member_resolution;
  "lib/assistant_proposals": typeof lib_assistant_proposals;
  "lib/assistant_shared": typeof lib_assistant_shared;
  "lib/assistant_tools": typeof lib_assistant_tools;
  "lib/billing_plans": typeof lib_billing_plans;
  "lib/editable_planning_record": typeof lib_editable_planning_record;
  "lib/email_addresses": typeof lib_email_addresses;
  "lib/email_config": typeof lib_email_config;
  "lib/email_extraction": typeof lib_email_extraction;
  "lib/email_extraction_node": typeof lib_email_extraction_node;
  "lib/email_timing": typeof lib_email_timing;
  "lib/gmail_forwarding_verification": typeof lib_gmail_forwarding_verification;
  "lib/googleAuth": typeof lib_googleAuth;
  "lib/helpers": typeof lib_helpers;
  "lib/householdMemberProfiles": typeof lib_householdMemberProfiles;
  "lib/html": typeof lib_html;
  "lib/inbound_recursion_guard": typeof lib_inbound_recursion_guard;
  "lib/itemDates": typeof lib_itemDates;
  "lib/itemVisibility": typeof lib_itemVisibility;
  "lib/item_fields": typeof lib_item_fields;
  "lib/item_read_model": typeof lib_item_read_model;
  "lib/item_series_apply": typeof lib_item_series_apply;
  "lib/kids": typeof lib_kids;
  "lib/llm_analytics": typeof lib_llm_analytics;
  "lib/localDay": typeof lib_localDay;
  "lib/notification_email_templates": typeof lib_notification_email_templates;
  "lib/resend_inbound_payload": typeof lib_resend_inbound_payload;
  "lib/review_queue": typeof lib_review_queue;
  "lib/stripe_billing": typeof lib_stripe_billing;
  "lib/waitlistAggregate": typeof lib_waitlistAggregate;
  meta_conversions: typeof meta_conversions;
  meta_conversions_internal: typeof meta_conversions_internal;
  migrations: typeof migrations;
  notifications: typeof notifications;
  onboarding: typeof onboarding;
  owner_alerts: typeof owner_alerts;
  quickcreate: typeof quickcreate;
  resend_actions: typeof resend_actions;
  resend_http: typeof resend_http;
  revenuecat_http: typeof revenuecat_http;
  seed: typeof seed;
  users: typeof users;
  waitlist: typeof waitlist;
  widget: typeof widget;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  agent: import("@convex-dev/agent/_generated/component.js").ComponentApi<"agent">;
  waitlistAggregate: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"waitlistAggregate">;
  migrations: import("@convex-dev/migrations/_generated/component.js").ComponentApi<"migrations">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
};
