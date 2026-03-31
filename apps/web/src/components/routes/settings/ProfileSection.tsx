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
				timezone: user.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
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
			<h2 className="text-lg font-medium mb-4">Profile</h2>
			<form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 max-w-sm">
				<div className="flex flex-col gap-1.5">
					<Label htmlFor="profile-email">Email</Label>
					<Input
						id="profile-email"
						type="email"
						value={user?.email ?? ""}
						readOnly
						disabled
						className="bg-muted"
					/>
				</div>
				<div className="flex flex-col gap-1.5">
					<Label htmlFor="profile-name">Display name</Label>
					<Input
						id="profile-name"
						{...register("name")}
						placeholder="Your name"
					/>
					{errors.name && (
						<p className="text-destructive text-sm">{errors.name.message}</p>
					)}
				</div>
				<div className="flex flex-col gap-1.5">
					<Label htmlFor="profile-timezone">Timezone</Label>
					<Select
						value={watch("timezone")}
						onValueChange={(val) => setValue("timezone", val, { shouldDirty: true })}
					>
						<SelectTrigger id="profile-timezone">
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
				<Button type="submit" disabled={isSubmitting || !isDirty} className="w-fit">
					{isSubmitting ? "Saving…" : "Save changes"}
				</Button>
			</form>
		</section>
	);
}
