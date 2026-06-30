jest.mock("@/lib/storeReview", () => ({
	isReviewAvailable: jest.fn(),
	requestReview: jest.fn(),
}));

jest.mock("@/lib/analytics", () => ({
	trackEvent: jest.fn(),
}));

import { trackEvent } from "@/lib/analytics";
import { isReviewAvailable, requestReview } from "@/lib/storeReview";
import { maybeRequestMobileReview } from "./useMobileRatingPrompt";

const mockIsReviewAvailable = isReviewAvailable as jest.MockedFunction<
	typeof isReviewAvailable
>;
const mockRequestReview = requestReview as jest.MockedFunction<
	typeof requestReview
>;
const mockTrackEvent = trackEvent as jest.MockedFunction<typeof trackEvent>;

describe("maybeRequestMobileReview", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		mockIsReviewAvailable.mockResolvedValue(true);
		mockRequestReview.mockResolvedValue(undefined);
	});

	test("does nothing when the approval is not the qualifying one", async () => {
		const recordApproval = jest
			.fn()
			.mockResolvedValue({ shouldRequestReview: false });
		const markRequested = jest.fn().mockResolvedValue(null);

		await maybeRequestMobileReview(recordApproval, markRequested);

		expect(recordApproval).toHaveBeenCalledTimes(1);
		expect(mockIsReviewAvailable).not.toHaveBeenCalled();
		expect(mockRequestReview).not.toHaveBeenCalled();
		expect(markRequested).not.toHaveBeenCalled();
	});

	test("requests review and latches it on the qualifying approval", async () => {
		const recordApproval = jest
			.fn()
			.mockResolvedValue({ shouldRequestReview: true });
		const markRequested = jest.fn().mockResolvedValue(null);

		await maybeRequestMobileReview(recordApproval, markRequested);

		expect(mockRequestReview).toHaveBeenCalledTimes(1);
		expect(mockTrackEvent).toHaveBeenCalledWith("rating_prompt_requested", {
			surface: "ios",
		});
		expect(markRequested).toHaveBeenCalledTimes(1);
	});

	test("skips the prompt and reports unavailable when StoreReview has no action", async () => {
		mockIsReviewAvailable.mockResolvedValue(false);
		const recordApproval = jest
			.fn()
			.mockResolvedValue({ shouldRequestReview: true });
		const markRequested = jest.fn().mockResolvedValue(null);

		await maybeRequestMobileReview(recordApproval, markRequested);

		expect(mockRequestReview).not.toHaveBeenCalled();
		expect(markRequested).not.toHaveBeenCalled();
		expect(mockTrackEvent).toHaveBeenCalledWith("rating_prompt_unavailable", {
			surface: "ios",
		});
	});

	test("does not latch when requestReview throws (stays eligible to retry)", async () => {
		mockRequestReview.mockRejectedValue(new Error("OS declined"));
		const recordApproval = jest
			.fn()
			.mockResolvedValue({ shouldRequestReview: true });
		const markRequested = jest.fn().mockResolvedValue(null);

		await expect(
			maybeRequestMobileReview(recordApproval, markRequested),
		).resolves.toBeUndefined();

		expect(markRequested).not.toHaveBeenCalled();
		expect(mockTrackEvent).not.toHaveBeenCalledWith(
			"rating_prompt_requested",
			expect.anything(),
		);
	});

	test("swallows a failing record mutation without throwing", async () => {
		const recordApproval = jest.fn().mockRejectedValue(new Error("network"));
		const markRequested = jest.fn().mockResolvedValue(null);

		await expect(
			maybeRequestMobileReview(recordApproval, markRequested),
		).resolves.toBeUndefined();
		expect(mockRequestReview).not.toHaveBeenCalled();
	});
});
