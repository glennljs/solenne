import {
	buildAppVersionPolicyArgs,
	queryAppVersionPolicy,
} from "./appVersionPolicy";

describe("app version policy client", () => {
	test("builds Convex query args with client metadata", () => {
		expect(
			buildAppVersionPolicyArgs({
				platform: "ios",
				appVersion: "1.1.0",
				buildNumber: "31",
			}),
		).toEqual({
			platform: "ios",
			appVersion: "1.1.0",
			buildNumber: "31",
		});
	});

	test("omits empty optional query args", () => {
		expect(
			buildAppVersionPolicyArgs({
				platform: "android",
			}),
		).toEqual({
			platform: "android",
		});
	});

	test("queries the Convex app version policy", async () => {
		const policy = {
			platform: "ios",
			current: { appVersion: "1.1.0", buildNumber: "30" },
			minimum: { appVersion: "1.1.1" },
			update: {
				required: true,
				message: "Update required.",
				storeUrl: "https://apps.apple.com/app/solenne/id1",
			},
		} as const;
		const query = jest.fn().mockResolvedValue(policy);

		await expect(
			queryAppVersionPolicy({ query } as never, {
				platform: "ios",
				appVersion: "1.1.0",
				buildNumber: "30",
			}),
		).resolves.toEqual(policy);
		expect(query).toHaveBeenCalledWith(expect.anything(), {
			platform: "ios",
			appVersion: "1.1.0",
			buildNumber: "30",
		});
	});

	test("fails open when the Convex query rejects", async () => {
		const query = jest.fn().mockRejectedValue(new Error("offline"));

		await expect(
			queryAppVersionPolicy({ query } as never, {
				platform: "ios",
				appVersion: "1.1.0",
				buildNumber: "30",
			}),
		).resolves.toBeNull();
	});
});
