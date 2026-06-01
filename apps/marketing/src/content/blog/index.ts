import organiseFamilyTasks from "./posts/best-way-to-organise-family-tasks.json";
import bestAiFamilyCalendarAppsSchoolEmails from "./posts/best-ai-family-calendar-apps-school-emails.json";
import bestAppsFamilyTaskManagement from "./posts/best-apps-family-task-management.json";
import coziVsSolenneSchoolEmailsFamilyTasks from "./posts/cozi-vs-solenne-school-emails-family-tasks.json";
import divideFamilyAdminWithYourPartner from "./posts/divide-family-admin-with-your-partner.json";
import familyCalendarVsActionInbox from "./posts/family-calendar-vs-family-action-inbox.json";
import familyCalendarVsTaskList from "./posts/family-calendar-vs-family-task-list.json";
import familyTaskManagement from "./posts/family-task-management-system-busy-parents.json";
import forgotPermissionSlipAgain from "./posts/forgot-the-permission-slip-again.json";
import googleCalendarVsSolenneSchoolEmailsPermissionSlips from "./posts/google-calendar-vs-solenne-school-emails-permission-slips.json";
import shareSchoolEmailsWithYourPartner from "./posts/how-to-share-school-emails-with-your-partner.json";
import jamVsSolenneSchoolEmailsFamilyCalendar from "./posts/jam-vs-solenne-school-emails-family-calendar.json";
import trackSchoolFlyersPdfsPermissionSlips from "./posts/keep-track-school-flyers-pdfs-permission-slips.json";
import manageSchoolEmailsCalendarTasks from "./posts/manage-school-emails-family-calendar-tasks.json";
import reduceInvisibleHouseholdLabor from "./posts/reduce-invisible-household-labor-busy-parents.json";
import schoolCommunicationAppsVsFamilyActionInbox from "./posts/school-communication-apps-vs-family-action-inbox.json";
import senseVsSolenneSchoolEmailsFamilyCalendar from "./posts/sense-vs-solenne-school-emails-family-calendar.json";
import trackSchoolEmails from "./posts/the-best-way-to-keep-track-of-school-emails-permission-slips-and-deadlines.json";
import weeklyFamilyPlanningRoutine from "./posts/weekly-family-planning-routine.json";
import type { BlogPost } from "./types";

export const blogPosts: BlogPost[] = [
	manageSchoolEmailsCalendarTasks,
	trackSchoolFlyersPdfsPermissionSlips,
	weeklyFamilyPlanningRoutine,
	reduceInvisibleHouseholdLabor,
	divideFamilyAdminWithYourPartner,
	bestAppsFamilyTaskManagement,
	familyCalendarVsActionInbox,
	bestAiFamilyCalendarAppsSchoolEmails,
	coziVsSolenneSchoolEmailsFamilyTasks,
	jamVsSolenneSchoolEmailsFamilyCalendar,
	senseVsSolenneSchoolEmailsFamilyCalendar,
	googleCalendarVsSolenneSchoolEmailsPermissionSlips,
	schoolCommunicationAppsVsFamilyActionInbox,
	organiseFamilyTasks,
	familyTaskManagement,
	familyCalendarVsTaskList,
	trackSchoolEmails,
	forgotPermissionSlipAgain,
	shareSchoolEmailsWithYourPartner,
] as BlogPost[];

export const blogRoutePaths = blogPosts.map(
	(post) => `/blog/${post.slug}` as const,
);

export function getBlogPostBySlug(slug: string) {
	return blogPosts.find((post) => post.slug === slug);
}

export function getRelatedBlogPosts(post: BlogPost, limit = 2) {
	const selected = new Set<string>();
	const relatedPosts: BlogPost[] = [];

	function addPost(candidate: BlogPost | undefined) {
		if (!candidate || candidate.slug === post.slug || selected.has(candidate.slug)) {
			return;
		}

		selected.add(candidate.slug);
		relatedPosts.push(candidate);
	}

	for (const slug of post.relatedPostSlugs ?? []) {
		addPost(getBlogPostBySlug(slug));

		if (relatedPosts.length >= limit) {
			return relatedPosts;
		}
	}

	for (const candidate of blogPosts) {
		addPost(candidate);

		if (relatedPosts.length >= limit) {
			return relatedPosts;
		}
	}

	return relatedPosts;
}

export function getBlogPostByPath(pathname: string) {
	const slug = pathname.replace(/^\/blog\//, "").replace(/\/+$/, "");
	return getBlogPostBySlug(slug);
}

export type { BlogBlock, BlogCta, BlogFaq, BlogPost, BlogSection } from "./types";
