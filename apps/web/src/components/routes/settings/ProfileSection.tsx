import { api } from "@convex/_generated/api";
import { useQuery } from "convex/react";
import { ProfileSectionForm } from "./ProfileSectionForm";

export const ProfileSection = () => {
	const user = useQuery(api.users.getCurrentUser);

	return (
		<section>
			<div className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--solenne-text-muted)] mb-2 pl-1">
				Profile
			</div>
			<ProfileSectionForm key={user?._id ?? "loading"} user={user} />
		</section>
	);
};
