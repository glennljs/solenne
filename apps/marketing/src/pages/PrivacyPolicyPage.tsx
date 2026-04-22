import { LegalPageLayout } from "@/components/shared/LegalPageLayout";

export function PrivacyPolicyPage() {
	return (
		<LegalPageLayout
			page="privacy"
			eyebrow="Privacy Policy"
			title="How Solenne handles personal information"
			subtitle="This policy explains what information Solenne collects, how we use it, when we share it, and what choices you have."
			effectiveDate="April 23, 2026"
		>
			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					1. Scope of this policy
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					This Privacy Policy applies to the Solenne website, waitlist,
					early-access product, and related communications. It covers
					information we collect directly from you, from your use of the
					service, and from connected workflows such as account verification,
					household invites, and email forwarding into Solenne.
				</p>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					2. Information we collect
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					Depending on how you use Solenne, we may collect:
				</p>
				<ul className="mt-4 space-y-2 pl-5 text-base leading-relaxed text-espresso-75">
					<li>
						waitlist information such as your email address and when you joined,
					</li>
					<li>
						account information such as your email address, password-auth
						records, name, timezone, and profile data returned by sign-in
						providers,
					</li>
					<li>
						household information such as household names, member roles, invite
						records, and related activity,
					</li>
					<li>
						email-routing information such as your Solenne forwarding address,
						message sender and recipient metadata, subject lines, snippets,
						normalized message content, attachment descriptors, and related
						processing state,
					</li>
					<li>
						planning information such as extracted candidates, calendar items,
						tasks, deadlines, assignments, item history, and review feedback,
					</li>
					<li>
						communications such as verification emails, invite emails, waitlist
						emails, and support messages, and
					</li>
					<li>
						usage and analytics information such as page views, feature
						interactions, household grouping, browser events, and similar
						telemetry.
					</li>
				</ul>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					3. How we collect information
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We collect information when you submit a waitlist form, create an
					account, sign in, join or create a household, send or forward emails
					to Solenne, review extracted items, copy a forwarding address, click
					through the product, or contact us.
				</p>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We also receive information from service providers involved in
					authentication, analytics, infrastructure, and email delivery or
					intake.
				</p>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					4. How we use information
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We use personal information to:
				</p>
				<ul className="mt-4 space-y-2 pl-5 text-base leading-relaxed text-espresso-75">
					<li>operate, maintain, and secure Solenne,</li>
					<li>create and manage user accounts and households,</li>
					<li>
						process emails that reach Solenne and generate extracted planning
						items,
					</li>
					<li>
						show shared calendars, inbox queues, settings, and other household
						workflows,
					</li>
					<li>
						send verification emails, invitations, service notices, and waitlist
						updates,
					</li>
					<li>debug issues, monitor performance, and improve the product,</li>
					<li>prevent abuse, fraud, and unauthorized access, and</li>
					<li>comply with legal obligations and enforce our terms.</li>
				</ul>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					5. Analytics, cookies, and similar technologies
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					Solenne uses analytics tooling to understand how people use the public
					site and product. This may include page views, clicks, navigation
					events, and similar behavioral data, along with identifiers stored in
					cookies or local browser storage by our analytics providers.
				</p>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We use this information to understand feature adoption, monitor
					reliability, and improve the service. We do not use it to sell your
					personal information.
				</p>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					6. When we share information
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We may share information with service providers that help us run
					Solenne, such as providers for hosting and application infrastructure,
					authentication, email delivery and inbound email processing, analytics,
					and customer support.
				</p>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We may also share information when required by law, to protect rights
					or safety, in connection with enforcing our terms, or as part of a
					reorganization, financing, acquisition, or asset sale.
				</p>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We do not sell your personal information, and we do not share it with
					third parties for their own independent marketing.
				</p>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					7. Email-derived data
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					If you forward emails into Solenne or configure Gmail forwarding, we
					use the resulting messages to extract planning information for your
					household. That can include sender details, subject lines, message
					snippets, normalized text or HTML, verification content, and
					extracted evidence tied to calendar items or review candidates.
				</p>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We retain the email-derived data we need to operate the workflow,
					debug issues, support verification flows, and preserve the household
					record of extracted items. We may reduce, transform, or remove message
					content over time as product behavior evolves, but this policy should
					not be read as a promise that message content is never stored.
				</p>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					8. Data retention
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We keep personal information for as long as reasonably necessary to
					provide the service, maintain household records, support the waitlist,
					comply with legal obligations, resolve disputes, and enforce our
					agreements.
				</p>
				<ul className="mt-4 space-y-2 pl-5 text-base leading-relaxed text-espresso-75">
					<li>
						Waitlist entries may be retained until access is granted, the waitlist
						is closed, or deletion is requested.
					</li>
					<li>
						Account and household information may be retained while your account
						or household remains active.
					</li>
					<li>
						Deleted-account workflows may complete asynchronously, and some data
						may remain in backups or logs for a limited period.
					</li>
				</ul>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					9. Your choices
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					Depending on your use of Solenne, you may be able to:
				</p>
				<ul className="mt-4 space-y-2 pl-5 text-base leading-relaxed text-espresso-75">
					<li>update your profile details inside the app,</li>
					<li>stop forwarding emails to Solenne at any time,</li>
					<li>request removal from the waitlist,</li>
					<li>delete your account, or</li>
					<li>contact us to request access, correction, or deletion.</li>
				</ul>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					To make a privacy request, email{" "}
					<a
						href="mailto:solenneapp@gmail.com"
						className="text-sage underline decoration-sage/30 underline-offset-4"
					>
						solenneapp@gmail.com
					</a>
					.
				</p>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					10. Security
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We use reasonable administrative, technical, and organizational
					measures to protect personal information. No method of transmission or
					storage is perfectly secure, so we cannot guarantee absolute security.
				</p>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					11. Children's privacy
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					Solenne is designed for family organization, but it is not directed to
					children under 13 to use independently. If you believe a child has
					provided personal information to Solenne without appropriate
					authorization, contact us and we will review the request.
				</p>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">
					12. Changes to this policy
				</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					We may update this Privacy Policy from time to time. If we make a
					material change, we will post the revised version here and update the
					effective date above. Your continued use of Solenne after the updated
					policy takes effect means the revised policy will apply.
				</p>
			</section>

			<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
				<h2 className="text-2xl font-medium text-espresso">13. Contact</h2>
				<p className="mt-3 text-base leading-relaxed text-espresso-75">
					If you have questions about this Privacy Policy or want to submit a
					privacy request, contact{" "}
					<a
						href="mailto:solenneapp@gmail.com"
						className="text-sage underline decoration-sage/30 underline-offset-4"
					>
						solenneapp@gmail.com
					</a>
					.
				</p>
			</section>
		</LegalPageLayout>
	);
}
