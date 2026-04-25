import { Button } from "@solenne/ui";
import { Link, useRouter } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { BrandMark } from "./BrandMark";

export function NotFoundPage() {
	const router = useRouter();
	const { isAuthenticated } = useConvexAuth();
	const homeTo = isAuthenticated ? "/inbox" : "/sign-in";

	return (
		<div className="flex min-h-screen items-center justify-center px-6 py-12">
			<div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
				<BrandMark className="h-10 w-10" />
				<div className="flex flex-col gap-2">
					<p className="text-sm font-medium tracking-widest text-[var(--ui-color-espresso-50)] uppercase">
						404
					</p>
					<h1 className="font-[var(--ui-font-display)] text-3xl text-[var(--ui-color-espresso)]">
						Page not found
					</h1>
					<p className="text-sm leading-6 text-[var(--ui-color-espresso-50)]">
						The page you're looking for doesn't exist or may have moved.
					</p>
				</div>
				<div className="flex flex-wrap items-center justify-center gap-3">
					<Button variant="outline" onClick={() => router.history.back()}>
						Go back
					</Button>
					<Link to={homeTo} preload="intent">
						<Button>Take me home</Button>
					</Link>
				</div>
			</div>
		</div>
	);
}
