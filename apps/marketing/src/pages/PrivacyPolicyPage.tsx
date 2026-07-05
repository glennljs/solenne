import {
	LegalPageLayout,
	LegalSection,
} from "@/components/shared/LegalPageLayout";

export function PrivacyPolicyPage() {
	return (
		<LegalPageLayout
			page="privacy"
			eyebrow="Privacy Policy"
			title="How Solenne handles personal information"
			subtitle="This policy explains what information Solenne collects, how we use it, when we share it, how long we keep it, and what choices you have."
			effectiveDate="June 7, 2026"
		>
			<LegalSection title="1. Scope and who we are">
				<p>
					This Privacy Policy applies to the Solenne website, waitlist,
					early-access product, and related communications. References to
					"Solenne," "we," "us," and "our" mean the Solenne service and the
					people operating it under the Solenne name.
				</p>
				<p>
					Solenne is not currently offered to individuals located in the
					European Economic Area, the United Kingdom, or Switzerland. If you are
					in one of those regions, do not use Solenne or submit personal
					information to us unless we have separately agreed in writing that the
					service is available to you.
				</p>
			</LegalSection>

			<LegalSection title="2. Information we collect">
				<p>Depending on how you use Solenne, we may collect:</p>
				<ul className="list-disc space-y-2 pl-5">
					<li>
						waitlist information such as your email address and when you joined,
					</li>
					<li>
						account information such as your email address, authentication
						records, name, timezone, and profile data returned by sign-in
						providers such as Google,
					</li>
					<li>
						household information such as household names, member roles, invite
						records, and related activity,
					</li>
					<li>
						email-routing information such as your Solenne forwarding address,
						message sender and recipient metadata, dates, subject lines,
						snippets, normalized message text or HTML, attachment descriptors or
						attachment content if processed, forwarding-verification details,
						and related processing state,
					</li>
					<li>
						planning information such as extracted candidates, calendar items,
						tasks, deadlines, assignments, item history, and review feedback,
					</li>
					<li>
						communications such as verification emails, invite emails, waitlist
						emails, onboarding messages, reminders, support messages, and
						feedback, and
					</li>
					<li>
						usage, device, diagnostic, and analytics information such as page
						views, clicks, feature interactions, household grouping, browser
						events, IP-derived information, errors, log data, and similar
						telemetry.
					</li>
				</ul>
			</LegalSection>

			<LegalSection title="3. How we collect information">
				<p>
					We collect information when you submit a waitlist form, create an
					account, sign in, join or create a household, send or forward emails
					to Solenne, review extracted items, copy a forwarding address, click
					through the product, or contact us.
				</p>
				<p>
					We may also collect information from other household members who
					invite you or add household content, from third parties whose emails
					or details appear in messages forwarded to Solenne, and from service
					providers involved in authentication, analytics, infrastructure,
					email delivery, inbound email processing, and AI-assisted extraction.
				</p>
			</LegalSection>

			<LegalSection title="4. How we use information">
				<p>We use personal information to:</p>
				<ul className="list-disc space-y-2 pl-5">
					<li>operate, maintain, protect, and improve Solenne,</li>
					<li>create and manage user accounts, households, and invites,</li>
					<li>
						receive, normalize, route, and process emails that reach Solenne,
					</li>
					<li>
						generate, display, review, edit, and store extracted planning items,
						calendar entries, tasks, reminders, and household history,
					</li>
					<li>
						use AI extraction providers, currently OpenRouter routing to Gemini
						models, to identify planning information from forwarded email
						content,
					</li>
					<li>
						send verification emails, invitations, service notices, waitlist
						updates, onboarding messages, reminders, and support responses,
					</li>
					<li>
						debug issues, monitor performance, measure feature adoption, and
						improve reliability,
					</li>
					<li>prevent abuse, fraud, unauthorized access, and misuse, and</li>
					<li>comply with legal obligations and enforce our terms.</li>
				</ul>
			</LegalSection>

			<LegalSection title="5. Analytics, cookies, and similar technologies">
				<p>
					Solenne uses analytics and measurement tooling, currently PostHog,
					Meta Pixel, and Meta Conversions API, to understand how people use
					the public site and product and to measure the effectiveness of our
					advertising. This may include page views, clicks, navigation events,
					waitlist events, signup events, feature interactions, device or
					browser information, approximate location derived from IP address,
					limited hashed account identifiers, and identifiers stored in cookies
					or local browser storage.
				</p>
				<p>
					We use analytics to understand feature adoption, monitor reliability,
					improve the service, and measure and optimize ads for Solenne. We do
					not sell personal information for money, and we do not allow service
					providers to use household content for their own independent
					marketing. We do not currently respond to browser "Do Not Track"
					signals except where required by law.
				</p>
			</LegalSection>

			<LegalSection title="6. When we share information">
				<p>
					We may share personal information with service providers and
					processors that help us run Solenne, including providers for hosting
					and application infrastructure, authentication, email delivery,
					inbound email processing, analytics, AI extraction, monitoring,
					security, and customer support. These providers may include Convex,
					Resend, PostHog, Meta, Google, OpenRouter, and the model providers
					reached through OpenRouter.
				</p>
				<p>
					Household content may be visible to other members of the same
					household according to their role and the product features available
					to that household. If you invite someone into a household, you are
					responsible for that decision and for managing their access.
				</p>
				<p>
					We may also share information when required by law, to protect rights
					or safety, to investigate abuse or security issues, to enforce our
					terms, or as part of a reorganization, financing, acquisition, merger,
					asset sale, or similar transaction.
				</p>
				<p>
					We do not sell personal information, and we do not share personal
					information with third parties for their own independent marketing.
				</p>
			</LegalSection>

			<LegalSection title="7. Email-derived data and AI processing">
				<p>
					If you forward emails into Solenne or configure Gmail forwarding, we
					use the resulting messages to extract planning information for your
					household. That can include sender details, recipient details, dates,
					subject lines, snippets, body content, verification content, links,
					attachment information, and extracted evidence tied to calendar items
					or review candidates.
				</p>
				<p>
					Forwarded emails may contain information about children, family
					members, schools, activities, caregivers, medical appointments,
					payment obligations, or other third parties. You are responsible for
					forwarding only messages that you have the right and authority to send
					to Solenne.
				</p>
				<p>
					If you register your kids' names and nicknames in household settings,
					we include that list in extraction requests so Solenne can tag items
					with the kid they relate to. These names accompany email content that
					typically already contains them, and they are covered by the same
					no-training, no-retention configuration described below.</p>
				<p>
					Production extraction requests are configured so our AI routing and
					model providers do not train on or retain submitted email content. We
					do not use household content to train public AI models. Humans
					operating Solenne may review forwarded email content only when you
					request support, when necessary to investigate security, abuse,
					reliability, or operational issues, or when required by law.
				</p>
				<p>
					We retain the email-derived data we need to operate the workflow,
					debug issues, support verification flows, and preserve the household
					record of extracted items. We may reduce, transform, or remove message
					content over time as product behavior evolves, but this policy should
					not be read as a promise that message content is never stored.
				</p>
			</LegalSection>

			<LegalSection title="8. Children's and minor privacy">
				<p>
					Solenne is designed for adults managing household logistics. The
					service is not directed to children or teens, and users under 18 may
					not create accounts or use Solenne independently.
				</p>
				<p>
					Adult account holders may store or forward household information about
					minors, such as school, activity, appointment, deadline, or caregiver
					information, only when they have the legal right and authority to do
					so. Do not invite a minor to create an account unless Solenne has
					separately released a minor-account feature with appropriate consent
					and safety controls.
				</p>
				<p>
					If you believe a child or teen has created an account, or that a
					child's personal information was provided without appropriate
					authorization, contact us and we will review the request.
				</p>
			</LegalSection>

			<LegalSection title="9. International storage and transfers">
				<p>
					Solenne is operated from Singapore and uses infrastructure and service
					providers that may process and store information in the United States,
					Singapore, and other countries. Those countries may have data
					protection laws that differ from the laws where you live.
				</p>
				<p>
					Because Solenne is not currently offered in the European Economic
					Area, the United Kingdom, or Switzerland, you should not use Solenne
					from those regions or submit personal information governed by those
					regimes unless we have separately agreed in writing that the service
					is available to you. If we later support those regions, we expect to
					update this policy and related contractual safeguards before doing so.
				</p>
			</LegalSection>

			<LegalSection title="10. Data retention">
				<p>
					We keep personal information for as long as reasonably necessary to
					provide the service, maintain household records, support the waitlist,
					comply with legal obligations, resolve disputes, enforce our
					agreements, and protect Solenne and its users.
				</p>
				<ul className="list-disc space-y-2 pl-5">
					<li>
						Waitlist entries may be retained until access is granted, the
						waitlist is closed, or deletion is requested.
					</li>
					<li>
						Account, household, message, and planning information may be retained
						while your account or household remains active.
					</li>
					<li>
						Support, security, analytics, and diagnostic records may be retained
						for a reasonable period after the underlying interaction.
					</li>
					<li>
						Deleted-account and deletion-request workflows may complete
						asynchronously, and some information may remain in backups, logs,
						audit records, or legal-preservation records for a limited period.
					</li>
				</ul>
			</LegalSection>

			<LegalSection title="11. Your choices and requests">
				<p>Depending on your use of Solenne, you may be able to:</p>
				<ul className="list-disc space-y-2 pl-5">
					<li>update your profile details inside the app,</li>
					<li>stop forwarding emails to Solenne at any time,</li>
					<li>remove household members or leave a household,</li>
					<li>request removal from the waitlist,</li>
					<li>delete your account, or</li>
					<li>
						contact us to request access, correction, deletion, portability, or
						withdrawal of consent where required by applicable law.
					</li>
				</ul>
				<p>
					We may need to verify your identity and account authority before
					acting on a request. We may decline or limit a request where allowed
					by law, including when information must be retained for security,
					legal, dispute-resolution, backup, or household-integrity reasons.
				</p>
				<p>
					To make a privacy request, email{" "}
					<a
						href="mailto:support@solenne.life"
						className="text-sage underline decoration-sage/30 underline-offset-4"
					>
						support@solenne.life
					</a>
					.
				</p>
			</LegalSection>

			<LegalSection title="12. Security">
				<p>
					We use reasonable administrative, technical, and organizational
					measures to protect personal information. No method of transmission or
					storage is perfectly secure, so we cannot guarantee absolute security.
					You are responsible for securing your account credentials and for
					configuring email forwarding rules carefully.
				</p>
			</LegalSection>

			<LegalSection title="13. Changes to this policy">
				<p>
					We may update this Privacy Policy from time to time. If we make a
					material change, we will post the revised version here and update the
					effective date above. Your continued use of Solenne after the updated
					policy takes effect means the revised policy will apply, except where
					applicable law requires a different form of notice or consent.
				</p>
			</LegalSection>

			<LegalSection title="14. Contact">
				<p>
					If you have questions about this Privacy Policy or want to submit a
					privacy request, contact{" "}
					<a
						href="mailto:support@solenne.life"
						className="text-sage underline decoration-sage/30 underline-offset-4"
					>
						support@solenne.life
					</a>
					.
				</p>
			</LegalSection>
		</LegalPageLayout>
	);
}
