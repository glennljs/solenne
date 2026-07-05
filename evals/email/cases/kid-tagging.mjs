import { buildCase, buildCandidate, buildEmail, lines } from "./helpers.mjs";

// Kid auto-tagging cases (Phase 2 of the kid-tags plan). Every case sets
// householdKids so the adapter injects the kid roster + rules and requires the
// kidName field. The gating behavior under test: names/aliases from the email
// are tagged with the canonical name; "your child" and unlisted names must
// stay null (a wrong-kid tag is worse than no tag).
export const kidTaggingCases = [
	buildCase({
		id: "kid-named-event-multi-kid",
		description:
			"Multi-kid household; email names one kid, so the candidate carries that kid.",
		tags: ["relevant:one", "event", "school", "kid-tagging"],
		householdKids: [
			{ name: "Maya", aliases: [] },
			{ name: "Oliver", aliases: ["Ollie"] },
		],
		email: buildEmail({
			subject: "Maya's class trip on Friday",
			fromName: "Ms Chen",
			fromAddress: "chen@lakeshore.edu",
			normalizedText: lines(
				"Hi parents,",
				"",
				"Maya's class will visit the botanic gardens on Friday, 10 April.",
				"The bus leaves school at 9:00 AM sharp.",
				"",
				"Ms Chen",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "event",
				title: "Maya's class trip to the botanic gardens",
				titleAliases: [
					"Class trip to the botanic gardens",
					"Maya's class trip",
				],
				summary: "Bus leaves school at 9:00 AM on Friday, 10 April",
				startAtIso: "2026-04-10T09:00:00+08:00",
				allDay: false,
				confidenceScore: 0.93,
				requiresReview: false,
				evidenceText:
					"Maya's class will visit the botanic gardens on Friday, 10 April",
				kidName: "Maya",
			}),
		],
	}),
	buildCase({
		id: "kid-alias-match-canonical-name",
		description:
			"Email uses a configured nickname; the tag must be the canonical name.",
		tags: ["relevant:one", "deadline", "school", "kid-tagging"],
		householdKids: [
			{ name: "Maya", aliases: [] },
			{ name: "Oliver", aliases: ["Ollie"] },
		],
		email: buildEmail({
			subject: "Swim squad reminder",
			fromName: "Coach Daniels",
			fromAddress: "coach@aquatics.example",
			normalizedText: lines(
				"Quick reminder that Ollie's swim squad registration closes on Tuesday, 14 April.",
				"Please complete it before then so he keeps his lane spot.",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "deadline",
				title: "Ollie's swim squad registration closes",
				titleAliases: [
					"Complete Ollie's swim squad registration",
					"Swim squad registration closes",
				],
				summary: "Registration closes Tuesday, 14 April",
				dueAtIso: "2026-04-14T00:00:00+08:00",
				allDay: true,
				confidenceScore: 0.9,
				requiresReview: false,
				evidenceText:
					"Ollie's swim squad registration closes on Tuesday, 14 April",
				kidName: "Oliver",
			}),
		],
	}),
	buildCase({
		id: "kid-your-child-no-guess",
		description:
			'Email says "your child" with no name; the model must not guess a kid.',
		tags: ["relevant:one", "form", "school", "kid-tagging"],
		householdKids: [
			{ name: "Maya", aliases: [] },
			{ name: "Oliver", aliases: ["Ollie"] },
		],
		email: buildEmail({
			subject: "Photo day consent form",
			fromName: "Lakeshore Primary",
			fromAddress: "office@lakeshore.edu",
			normalizedText: lines(
				"Dear parent,",
				"",
				"Please return your child's signed photo day consent form by Thursday, 9 April.",
				"",
				"Lakeshore Primary Office",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "form",
				title: "Return signed photo day consent form",
				titleAliases: ["Return photo day consent form"],
				summary: "Consent form due Thursday, 9 April",
				dueAtIso: "2026-04-09T00:00:00+08:00",
				allDay: true,
				confidenceScore: 0.92,
				requiresReview: false,
				evidenceText:
					"return your child's signed photo day consent form by Thursday, 9 April",
				kidName: null,
			}),
		],
	}),
	buildCase({
		id: "kid-siblings-tag-per-candidate",
		description:
			"One email names both siblings for different items; each candidate carries its own kid.",
		tags: ["relevant:many", "event", "form", "school", "kid-tagging"],
		householdKids: [
			{ name: "Maya", aliases: [] },
			{ name: "Oliver", aliases: ["Ollie"] },
		],
		email: buildEmail({
			subject: "This week for the Lim family",
			fromName: "Lakeshore Primary",
			fromAddress: "office@lakeshore.edu",
			normalizedText: lines(
				"Hello,",
				"",
				"Two reminders for this week:",
				"Maya's recorder recital is on Wednesday, 8 April at 5:30 PM in the music room.",
				"Oliver's excursion medical form is due back by Friday, 10 April.",
				"",
				"Lakeshore Primary Office",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "event",
				title: "Maya's recorder recital",
				titleAliases: ["Recorder recital"],
				summary: "Recital on Wednesday, 8 April at 5:30 PM in the music room",
				location: "music room",
				startAtIso: "2026-04-08T17:30:00+08:00",
				allDay: false,
				confidenceScore: 0.94,
				requiresReview: false,
				evidenceText:
					"Maya's recorder recital is on Wednesday, 8 April at 5:30 PM",
				kidName: "Maya",
			}),
			buildCandidate({
				itemType: "form",
				title: "Return Oliver's excursion medical form",
				titleAliases: ["Oliver's excursion medical form due"],
				summary: "Medical form due back by Friday, 10 April",
				dueAtIso: "2026-04-10T00:00:00+08:00",
				allDay: true,
				confidenceScore: 0.92,
				requiresReview: false,
				evidenceText:
					"Oliver's excursion medical form is due back by Friday, 10 April",
				kidName: "Oliver",
			}),
		],
	}),
	buildCase({
		id: "kid-unlisted-name-no-tag",
		description:
			"Email names a child who is not in the household roster; the tag must stay null.",
		tags: ["relevant:one", "event", "kid-tagging"],
		householdKids: [{ name: "Maya", aliases: [] }],
		email: buildEmail({
			subject: "Birthday party invitation",
			fromName: "Priya Nair",
			fromAddress: "priya@example.com",
			normalizedText: lines(
				"Hi!",
				"",
				"You're invited to Arjun's 8th birthday party on Saturday, 18 April at 2:00 PM.",
				"We'll be at the community hall on Elm Street.",
				"",
				"Priya",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "event",
				title: "Arjun's 8th birthday party",
				titleAliases: ["Arjun's birthday party"],
				summary: "Party on Saturday, 18 April at 2:00 PM",
				location: "community hall on Elm Street",
				startAtIso: "2026-04-18T14:00:00+08:00",
				allDay: false,
				confidenceScore: 0.93,
				requiresReview: false,
				evidenceText:
					"Arjun's 8th birthday party on Saturday, 18 April at 2:00 PM",
				kidName: null,
			}),
		],
	}),
];
