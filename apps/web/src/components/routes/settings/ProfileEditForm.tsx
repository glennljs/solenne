import { Button, Input, Label } from "@solenne/ui";
import { TIMEZONES } from "./settingsData";
import { settingsInputClass, settingsSmallButtonClass } from "./settingsStyles";

type ProfileEditFormProps = {
	draft: {
		name: string;
		timezone: string;
	};
	saving: boolean;
	onDraftChange: (draft: { name: string; timezone: string }) => void;
	onSave: () => void | Promise<void>;
	onCancel: () => void;
};

export const ProfileEditForm = ({
	draft,
	saving,
	onDraftChange,
	onSave,
	onCancel,
}: ProfileEditFormProps) => (
	<div className="space-y-3 px-5 py-4">
		<div className="grid gap-1">
			<Label htmlFor="settings-profile-name">Display name</Label>
			<Input
				id="settings-profile-name"
				value={draft.name}
				onChange={(event) =>
					onDraftChange({ ...draft, name: event.target.value })
				}
				className={settingsInputClass}
			/>
		</div>
		<div className="grid gap-1">
			<Label htmlFor="settings-profile-timezone">Timezone</Label>
			<select
				id="settings-profile-timezone"
				value={draft.timezone}
				onChange={(event) =>
					onDraftChange({ ...draft, timezone: event.target.value })
				}
				className={settingsInputClass}
			>
				{TIMEZONES.map((value) => (
					<option key={value} value={value}>
						{value.replace(/_/g, " ")}
					</option>
				))}
			</select>
		</div>
		<div className="flex items-center gap-2">
			<Button
				disabled={saving || draft.name.trim().length === 0}
				onClick={() => void onSave()}
				className={settingsSmallButtonClass}
				size="sm"
			>
				{saving ? "Saving" : "Save"}
			</Button>
			<Button
				onClick={onCancel}
				className={settingsSmallButtonClass}
				size="sm"
				variant="outline"
			>
				Cancel
			</Button>
		</div>
	</div>
);
