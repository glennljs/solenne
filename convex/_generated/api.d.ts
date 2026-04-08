/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as debug_ingestion_actions from "../debug_ingestion_actions.js";
import type * as email from "../email.js";
import type * as forwarding from "../forwarding.js";
import type * as gmail from "../gmail.js";
import type * as gmail_actions from "../gmail_actions.js";
import type * as gmail_http from "../gmail_http.js";
import type * as gmail_state from "../gmail_state.js";
import type * as household_members from "../household_members.js";
import type * as households from "../households.js";
import type * as http from "../http.js";
import type * as ingestion from "../ingestion.js";
import type * as ingestion_actions from "../ingestion_actions.js";
import type * as invites from "../invites.js";
import type * as items from "../items.js";
import type * as lib_account_deletion from "../lib/account_deletion.js";
import type * as lib_actionability from "../lib/actionability.js";
import type * as lib_email_extraction from "../lib/email_extraction.js";
import type * as lib_email_extraction_node from "../lib/email_extraction_node.js";
import type * as lib_email_timing from "../lib/email_timing.js";
import type * as lib_gmail_client from "../lib/gmail/client.js";
import type * as lib_gmail_config from "../lib/gmail/config.js";
import type * as lib_gmail_crypto from "../lib/gmail/crypto.js";
import type * as lib_gmail_message_parsing from "../lib/gmail/message_parsing.js";
import type * as lib_gmail_oauth from "../lib/gmail/oauth.js";
import type * as lib_gmail_oauth_redirect from "../lib/gmail/oauth_redirect.js";
import type * as lib_gmail_push from "../lib/gmail/push.js";
import type * as lib_gmail_source_controls from "../lib/gmail/source_controls.js";
import type * as lib_gmail_sync from "../lib/gmail/sync.js";
import type * as lib_gmail_types from "../lib/gmail/types.js";
import type * as lib_gmail_forwarding_verification from "../lib/gmail_forwarding_verification.js";
import type * as lib_helpers from "../lib/helpers.js";
import type * as lib_householdMemberProfiles from "../lib/householdMemberProfiles.js";
import type * as lib_itemDates from "../lib/itemDates.js";
import type * as lib_itemVisibility from "../lib/itemVisibility.js";
import type * as migrations from "../migrations.js";
import type * as onboarding from "../onboarding.js";
import type * as resend_actions from "../resend_actions.js";
import type * as resend_http from "../resend_http.js";
import type * as users from "../users.js";
import type * as waitlist from "../waitlist.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  crons: typeof crons;
  debug_ingestion_actions: typeof debug_ingestion_actions;
  email: typeof email;
  forwarding: typeof forwarding;
  gmail: typeof gmail;
  gmail_actions: typeof gmail_actions;
  gmail_http: typeof gmail_http;
  gmail_state: typeof gmail_state;
  household_members: typeof household_members;
  households: typeof households;
  http: typeof http;
  ingestion: typeof ingestion;
  ingestion_actions: typeof ingestion_actions;
  invites: typeof invites;
  items: typeof items;
  "lib/account_deletion": typeof lib_account_deletion;
  "lib/actionability": typeof lib_actionability;
  "lib/email_extraction": typeof lib_email_extraction;
  "lib/email_extraction_node": typeof lib_email_extraction_node;
  "lib/email_timing": typeof lib_email_timing;
  "lib/gmail/client": typeof lib_gmail_client;
  "lib/gmail/config": typeof lib_gmail_config;
  "lib/gmail/crypto": typeof lib_gmail_crypto;
  "lib/gmail/message_parsing": typeof lib_gmail_message_parsing;
  "lib/gmail/oauth": typeof lib_gmail_oauth;
  "lib/gmail/oauth_redirect": typeof lib_gmail_oauth_redirect;
  "lib/gmail/push": typeof lib_gmail_push;
  "lib/gmail/source_controls": typeof lib_gmail_source_controls;
  "lib/gmail/sync": typeof lib_gmail_sync;
  "lib/gmail/types": typeof lib_gmail_types;
  "lib/gmail_forwarding_verification": typeof lib_gmail_forwarding_verification;
  "lib/helpers": typeof lib_helpers;
  "lib/householdMemberProfiles": typeof lib_householdMemberProfiles;
  "lib/itemDates": typeof lib_itemDates;
  "lib/itemVisibility": typeof lib_itemVisibility;
  migrations: typeof migrations;
  onboarding: typeof onboarding;
  resend_actions: typeof resend_actions;
  resend_http: typeof resend_http;
  users: typeof users;
  waitlist: typeof waitlist;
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
  migrations: {
    lib: {
      cancel: FunctionReference<
        "mutation",
        "internal",
        { name: string },
        {
          batchSize?: number;
          cursor?: string | null;
          error?: string;
          isDone: boolean;
          latestEnd?: number;
          latestStart: number;
          name: string;
          next?: Array<string>;
          processed: number;
          state: "inProgress" | "success" | "failed" | "canceled" | "unknown";
        }
      >;
      cancelAll: FunctionReference<
        "mutation",
        "internal",
        { sinceTs?: number },
        Array<{
          batchSize?: number;
          cursor?: string | null;
          error?: string;
          isDone: boolean;
          latestEnd?: number;
          latestStart: number;
          name: string;
          next?: Array<string>;
          processed: number;
          state: "inProgress" | "success" | "failed" | "canceled" | "unknown";
        }>
      >;
      clearAll: FunctionReference<
        "mutation",
        "internal",
        { before?: number },
        null
      >;
      getStatus: FunctionReference<
        "query",
        "internal",
        { limit?: number; names?: Array<string> },
        Array<{
          batchSize?: number;
          cursor?: string | null;
          error?: string;
          isDone: boolean;
          latestEnd?: number;
          latestStart: number;
          name: string;
          next?: Array<string>;
          processed: number;
          state: "inProgress" | "success" | "failed" | "canceled" | "unknown";
        }>
      >;
      migrate: FunctionReference<
        "mutation",
        "internal",
        {
          batchSize?: number;
          cursor?: string | null;
          dryRun: boolean;
          fnHandle: string;
          name: string;
          next?: Array<{ fnHandle: string; name: string }>;
          oneBatchOnly?: boolean;
          reset?: boolean;
        },
        {
          batchSize?: number;
          cursor?: string | null;
          error?: string;
          isDone: boolean;
          latestEnd?: number;
          latestStart: number;
          name: string;
          next?: Array<string>;
          processed: number;
          state: "inProgress" | "success" | "failed" | "canceled" | "unknown";
        }
      >;
    };
  };
  resend: {
    lib: {
      cancelEmail: FunctionReference<
        "mutation",
        "internal",
        { emailId: string },
        null
      >;
      cleanupAbandonedEmails: FunctionReference<
        "mutation",
        "internal",
        { olderThan?: number },
        null
      >;
      cleanupOldEmails: FunctionReference<
        "mutation",
        "internal",
        { olderThan?: number },
        null
      >;
      createManualEmail: FunctionReference<
        "mutation",
        "internal",
        {
          from: string;
          headers?: Array<{ name: string; value: string }>;
          replyTo?: Array<string>;
          subject: string;
          to: Array<string> | string;
        },
        string
      >;
      get: FunctionReference<
        "query",
        "internal",
        { emailId: string },
        {
          bcc?: Array<string>;
          bounced?: boolean;
          cc?: Array<string>;
          clicked?: boolean;
          complained: boolean;
          createdAt: number;
          deliveryDelayed?: boolean;
          errorMessage?: string;
          failed?: boolean;
          finalizedAt: number;
          from: string;
          headers?: Array<{ name: string; value: string }>;
          html?: string;
          opened: boolean;
          replyTo: Array<string>;
          resendId?: string;
          segment: number;
          status:
            | "waiting"
            | "queued"
            | "cancelled"
            | "sent"
            | "delivered"
            | "delivery_delayed"
            | "bounced"
            | "failed";
          subject?: string;
          template?: {
            id: string;
            variables?: Record<string, string | number>;
          };
          text?: string;
          to: Array<string>;
        } | null
      >;
      getStatus: FunctionReference<
        "query",
        "internal",
        { emailId: string },
        {
          bounced: boolean;
          clicked: boolean;
          complained: boolean;
          deliveryDelayed: boolean;
          errorMessage: string | null;
          failed: boolean;
          opened: boolean;
          status:
            | "waiting"
            | "queued"
            | "cancelled"
            | "sent"
            | "delivered"
            | "delivery_delayed"
            | "bounced"
            | "failed";
        } | null
      >;
      handleEmailEvent: FunctionReference<
        "mutation",
        "internal",
        { event: any },
        null
      >;
      sendEmail: FunctionReference<
        "mutation",
        "internal",
        {
          bcc?: Array<string>;
          cc?: Array<string>;
          from: string;
          headers?: Array<{ name: string; value: string }>;
          html?: string;
          options: {
            apiKey: string;
            initialBackoffMs: number;
            onEmailEvent?: { fnHandle: string };
            retryAttempts: number;
            testMode: boolean;
          };
          replyTo?: Array<string>;
          subject?: string;
          template?: {
            id: string;
            variables?: Record<string, string | number>;
          };
          text?: string;
          to: Array<string>;
        },
        string
      >;
      updateManualEmail: FunctionReference<
        "mutation",
        "internal",
        {
          emailId: string;
          errorMessage?: string;
          resendId?: string;
          status:
            | "waiting"
            | "queued"
            | "cancelled"
            | "sent"
            | "delivered"
            | "delivery_delayed"
            | "bounced"
            | "failed";
        },
        null
      >;
    };
  };
};
