import { api } from "@convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";

const schema = z.object({
	name: z.string().min(1, "Name is required"),
	timezone: z.string().min(1, "Timezone is required"),
});

type FormValues = z.infer<typeof schema>;

const TIMEZONES = Intl.supportedValuesOf("timeZone");

export function ProfileSection() {
	const user = useQuery(api.users.getCurrentUser);
	const updateProfile = useMutation(api.users.updateProfile);

	const {
		register,
		handleSubmit,
		setValue,
		watch,
		reset,
		formState: { errors, isSubmitting, isDirty },
	} = useForm<FormValues>({
		resolver: zodResolver(schema),
		defaultValues: { name: "", timezone: "" },
	});

	useEffect(() => {
		if (user) {
			reset({
				name: user.name ?? "",
				timezone:
					user.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
			});
		}
	}, [user, reset]);

	const onSubmit = async (values: FormValues) => {
		try {
			await updateProfile({ name: values.name, timezone: values.timezone });
			trackEvent("profile_updated");
			reset(values);
		} catch (err) {
			log.error("Profile update failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		}
	};

	return (
		<section>
			<div className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--solenne-text-muted)] mb-2 pl-1">
				Profile
			</div>
			<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] shadow-[var(--solenne-card-shadow)] overflow-hidden">
				<form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
					{/* Email (read-only) */}
					<div className="flex justify-between items-center px-4 md:px-[18px] py-3.5 border-b border-[var(--border)]">
						<div className="flex items-center gap-3">
							<div className="w-[34px] h-[34px] rounded-[9px] bg-[var(--muted)] flex items-center justify-center text-base">
								✉️
							</div>
							<div>
								<div className="font-display font-medium text-sm">Email</div>
								<div className="text-xs text-[var(--solenne-text-muted)]">
									{user?.email ?? "—"}
								</div>
							</div>
						</div>
					</div>

					{/* Display name */}
					<div className="px-4 md:px-[18px] py-3.5 border-b border-[var(--border)]">
						<div className="flex items-center gap-3 mb-2">
							<div className="w-[34px] h-[34px] rounded-[9px] bg-[var(--muted)] flex items-center justify-center text-base">
								👤
							</div>
							<Label
								htmlFor="profile-name"
								className="font-display font-medium text-sm"
							>
								Display name
							</Label>
						</div>
						<Input
							id="profile-name"
							{...register("name")}
							placeholder="Your name"
							className="bg-[var(--background)] border-[var(--border)]"
						/>
						{errors.name && (
							<p className="text-[var(--solenne-danger)] text-xs mt-1">
								{errors.name.message}
							</p>
						)}
					</div>

					{/* Timezone */}
					<div className="px-4 md:px-[18px] py-3.5 border-b border-[var(--border)]">
						<div className="flex items-center gap-3 mb-2">
							<div className="w-[34px] h-[34px] rounded-[9px] bg-[var(--muted)] flex items-center justify-center text-base">
								🌐
							</div>
							<Label
								htmlFor="profile-timezone"
								className="font-display font-medium text-sm"
							>
								Timezone
							</Label>
						</div>
						<Select
							value={watch("timezone")}
							onValueChange={(val) =>
								setValue("timezone", val, { shouldDirty: true })
							}
						>
							<SelectTrigger
								id="profile-timezone"
								className="bg-[var(--background)] border-[var(--border)]"
							>
								<SelectValue placeholder="Select timezone" />
							</SelectTrigger>
							<SelectContent className="max-h-64">
								{TIMEZONES.map((tz) => (
									<SelectItem key={tz} value={tz}>
										{tz.replace(/_/g, " ")}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					{/* Save button */}
					<div className="px-4 md:px-[18px] py-3.5">
						<Button
							type="submit"
							disabled={isSubmitting || !isDirty}
							className="bg-[var(--solenne-accent)] hover:bg-[var(--solenne-accent-hover)] text-white font-display font-semibold text-sm rounded-[var(--radius-sm)]"
						>
							{isSubmitting ? "Saving…" : "Save changes"}
						</Button>
					</div>
				</form>
			</div>
		</section>
	);
}
