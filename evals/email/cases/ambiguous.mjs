import { buildCase, buildCandidate, buildEmail, lines } from "./helpers.mjs";

export const ambiguousCases = [
	buildCase({
		id: "ambiguous-parent-evening-switch",
		description:
			"School notice with a date change, but the exact pickup time and whether the event still runs all day are unclear.",
		tags: ["relevant:some", "ambiguous", "event", "pickup"],
		email: buildEmail({
			subject: "Update on Thursday's spring concert",
			fromName: "Ms. Rivera",
			fromAddress: "music@ridgeview-school.edu",
			snippet:
				"Concert still on Thursday, maybe earlier pickup? please read carefully.",
			normalizedText: lines(
				"Hi families,",
				"",
				"The spring concert is still planned for Thursday, May 8.",
				"We may need to shift the pickup window a little earlier because the program is running long.",
				"Please keep that evening open and watch for the final timing note later today.",
				"",
				"Thanks,",
				"Ms. Rivera",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "event",
				title: "Spring concert on Thursday, May 8",
				titleAliases: ["Thursday spring concert", "Spring concert"],
				summary: "School concert is still scheduled for Thursday evening",
				startAtIso: "2026-05-08T00:00:00+08:00",
				requiresReview: true,
				confidenceScore: 0.72,
				evidenceText: "The spring concert is still planned for Thursday, May 8.",
			}),
			buildCandidate({
				itemType: "pickup",
				title: "Watch for an earlier pickup window",
				titleAliases: ["Pickup window shift"],
				summary: "Pickup timing may move earlier, but the final time is not yet confirmed",
				requiresReview: true,
				confidenceScore: 0.61,
				evidenceText:
					"We may need to shift the pickup window a little earlier.",
			}),
		],
	}),
	buildCase({
		id: "ambiguous-payment-or-donation",
		description:
			"A parent email mixes a suggested donation with a possible required fee, but the obligation level is unclear.",
		tags: ["relevant:some", "ambiguous", "payment"],
		email: buildEmail({
			subject: "About the science lab contribution",
			fromName: "Class Rep",
			fromAddress: "classrep@oaklanepta.org",
			snippet:
				"Could you send something for the lab kit? not mandatory maybe, but helpful.",
			normalizedText: lines(
				"Hello parents,",
				"",
				"The science lab kit is still short on supplies.",
				"If you are able to contribute around $12 for materials, that would help a lot.",
				"I think the class teacher is also still deciding whether it will be collected this week or next.",
				"",
				"Thanks in advance,",
				"Jae",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "payment",
				title: "Possible $12 science lab contribution",
				titleAliases: ["Science lab contribution", "Lab kit contribution"],
				summary: "Suggested contribution for science lab materials",
				confidenceScore: 0.63,
				requiresReview: true,
				evidenceText:
					"If you are able to contribute around $12 for materials",
			}),
		],
	}),
	buildCase({
		id: "ambiguous-relative-date",
		description:
			"The message refers to 'next Friday' without a stable anchor and asks for a response plus a form.",
		tags: ["relevant:some", "ambiguous", "form", "deadline"],
		email: buildEmail({
			subject: "Camps registration follow-up",
			fromName: "Camp Admin",
			fromAddress: "admin@summersteps.org",
			snippet: "Need RSVP soon, maybe next Friday, and the waiver form too.",
			normalizedText: lines(
				"Hi there,",
				"",
				"We still need your RSVP for the July camp waitlist.",
				"Please reply by next Friday if you want a spot.",
				"The waiver form also needs to come back before we can confirm the booking.",
				"",
				"Best,",
				"Summer Steps",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "deadline",
				title: "Reply by next Friday for camp waitlist",
				titleAliases: ["Camp RSVP due next Friday"],
				summary: "Need a reply by next Friday, but the exact calendar date is not anchored",
				requiresReview: true,
				confidenceScore: 0.68,
				evidenceText: "Please reply by next Friday",
			}),
			buildCandidate({
				itemType: "form",
				title: "Return the camp waiver form",
				titleAliases: ["Camp waiver form"],
				summary: "Waiver form must be returned before the booking is confirmed",
				requiresReview: true,
				confidenceScore: 0.66,
				evidenceText: "The waiver form also needs to come back",
			}),
		],
	}),
	buildCase({
		id: "ambiguous-owner-and-action",
		description:
			"The email clearly mentions a task, but it is unclear whether the recipient or the sender's team should do it.",
		tags: ["relevant:some", "ambiguous", "task"],
		email: buildEmail({
			subject: "Basketball team sheets",
			fromName: "Coach Daniel",
			fromAddress: "coach@brookside-athletics.org",
			snippet: "Need the updated roster and maybe the emergency contacts list.",
			normalizedText: lines(
				"Team parents,",
				"",
				"We need the updated roster for Saturday.",
				"I am not sure if the office already has the emergency contact list, so please send it along if you have it.",
				"Thanks.",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "task",
				title: "Send the updated roster",
				titleAliases: ["Updated roster needed", "Roster for Saturday"],
				summary: "Updated roster is needed for Saturday",
				requiresReview: true,
				confidenceScore: 0.7,
				evidenceText: "We need the updated roster for Saturday.",
			}),
			buildCandidate({
				itemType: "task",
				title: "Share the emergency contact list if available",
				titleAliases: ["Emergency contact list"],
				summary: "Possibly send the emergency contact list if the family has it",
				requiresReview: true,
				confidenceScore: 0.58,
				evidenceText:
					"please send it along if you have it",
			}),
		],
	}),
	buildCase({
		id: "ambiguous-late-edition",
		description:
			"A change notice contains a clear event but the revised time is only described as 'around' a time.",
		tags: ["relevant:some", "ambiguous", "event"],
		email: buildEmail({
			subject: "Assembly moved to around 9",
			fromName: "Front Office",
			fromAddress: "office@meadowbrook.edu",
			snippet: "Assembly on Monday morning, maybe around nine now.",
			normalizedText: lines(
				"Good morning,",
				"",
				"The Monday assembly will still happen in the gym.",
				"It should start around 9:00 AM, but we may tweak the exact minute after the equipment check.",
				"Please have students arrive as normal.",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "event",
				title: "Monday assembly in the gym",
				titleAliases: ["Assembly in the gym", "Monday assembly"],
				summary: "Assembly is still happening on Monday morning",
				startAtIso: "2026-04-06T09:00:00+08:00",
				requiresReview: true,
				confidenceScore: 0.76,
				evidenceText: "The Monday assembly will still happen in the gym.",
			}),
		],
	}),
	buildCase({
		id: "ambiguous-format-and-timezone",
		description:
			"The message gives a call time in local wording, but timezone and whether it is the start or arrival time are unclear.",
		tags: ["relevant:some", "ambiguous", "event", "pickup"],
		email: buildEmail({
			subject: "Tournament day logistics",
			fromName: "Team Manager",
			fromAddress: "manager@cityswimclub.com",
			snippet: "Call time 7:30, but for arrive or start? bring bags too.",
			normalizedText: lines(
				"Hello swimmers,",
				"",
				"Saturday's tournament will be at the west pool.",
				"Call time is 7:30, though I am not sure if that means arrive by then or the warm-up start.",
				"Please bring your team bag and dry clothes for after the meet.",
				"Pickup may be a bit later depending on finals.",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "event",
				title: "Saturday tournament at the west pool",
				titleAliases: ["Tournament day", "West pool tournament"],
				summary: "Tournament takes place on Saturday at the west pool",
				requiresReview: true,
				confidenceScore: 0.73,
				evidenceText: "Saturday's tournament will be at the west pool.",
			}),
			buildCandidate({
				itemType: "bring",
				title: "Bring team bag and dry clothes",
				titleAliases: ["Team bag and dry clothes"],
				summary: "Items to bring for after the meet",
				requiresReview: false,
				confidenceScore: 0.81,
				evidenceText: "Please bring your team bag and dry clothes",
			}),
			buildCandidate({
				itemType: "pickup",
				title: "Pickup may run later after finals",
				titleAliases: ["Later pickup after finals"],
				summary: "Pickup timing may be delayed depending on finals",
				requiresReview: true,
				confidenceScore: 0.6,
				evidenceText: "Pickup may be a bit later depending on finals.",
			}),
		],
	}),
	buildCase({
		id: "ambiguous-club-dual-meaning",
		description:
			"The note could be a reminder, a deadline, or both, and the actual ask is phrased loosely.",
		tags: ["relevant:some", "ambiguous", "deadline", "task"],
		email: buildEmail({
			subject: "About the photo permission",
			fromName: "Room Parent",
			fromAddress: "roomparent@redwoodpta.org",
			snippet: "If possible, sign the photo slip by Thursday-ish.",
			normalizedText: lines(
				"Hi all,",
				"",
				"We still need the photo permission slip for the class album.",
				"If possible, could you sign and send it back by Thursday-ish?",
				"It is probably fine if it comes a little later, but the album team is trying to finish soon.",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "form",
				title: "Return the photo permission slip",
				titleAliases: ["Photo permission slip"],
				summary: "Permission slip is needed for the class album",
				requiresReview: true,
				confidenceScore: 0.77,
				evidenceText: "We still need the photo permission slip",
			}),
			buildCandidate({
				itemType: "deadline",
				title: "Send it back by Thursday-ish",
				titleAliases: ["Thursday-ish deadline"],
				summary: "Suggested return date is Thursday-ish, but it is not firm",
				requiresReview: true,
				confidenceScore: 0.55,
				evidenceText: "could you sign and send it back by Thursday-ish",
			}),
		],
	}),
	buildCase({
		id: "ambiguous-duplicate-reminder",
		description:
			"The email repeats the same request in two places with slightly different wording and a missing time anchor.",
		tags: ["relevant:some", "ambiguous", "form", "deadline"],
		email: buildEmail({
			subject: "Re: band trip slip",
			fromName: "Band Office",
			fromAddress: "band@northbridge.edu",
			snippet: "Need the trip slip soon, maybe this week, and again tomorrow?",
			normalizedText: lines(
				"Hello parents,",
				"",
				"We need the trip slip back this week.",
				"If you already signed it, great. If not, please send it in soon.",
				"Also, a reminder that tomorrow is the last day to hand it over if you want your child included in the bus list.",
				"",
				"Thanks,",
				"Band Office",
			),
		}),
		expectedCandidates: [
			buildCandidate({
				itemType: "form",
				title: "Return the band trip slip",
				titleAliases: ["Band trip slip", "Trip slip"],
				summary: "Trip slip must be returned this week",
				requiresReview: true,
				confidenceScore: 0.8,
				evidenceText: "We need the trip slip back this week.",
			}),
			buildCandidate({
				itemType: "deadline",
				title: "Last day to hand in the slip is tomorrow",
				titleAliases: ["Tomorrow slip deadline"],
				summary: "There is a last-day reminder for tomorrow, but the exact date is not anchored",
				requiresReview: true,
				confidenceScore: 0.64,
				evidenceText: "tomorrow is the last day to hand it over",
			}),
		],
	}),
];

