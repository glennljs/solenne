import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Sheet,
	SheetBody,
	SheetClose,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import type { CandidateReviewItemData } from "../routes/dashboard/CandidateReviewCard";

const FLAG_CATEGORIES = [
	{ value: "wrong_date", label: "Wrong date/time" },
	{ value: "wrong_type", label: "Wrong type" },
	{ value: "doesnt_exist", label: "Doesn't exist" },
	{ value: "duplicate", label: "Duplicate" },
	{ value: "other", label: "Other" },
] as const;

const ITEM_TYPE_OPTIONS = [
	{ value: "task", label: "Task" },
	{ value: "event", label: "Event" },
	{ value: "deadline", label: "Deadline" },
	{ value: "payment", label: "Payment" },
	{ value: "form", label: "Form" },
	{ value: "pickup", label: "Pickup" },
	{ value: "bring", label: "Bring" },
	{ value: "other", label: "Other" },
] as const;

const ACTIONABILITY_OPTIONS = [
	{ value: "action", label: "Action" },
	{ value: "fyi", label: "FYI" },
] as const;

type DrawerMode = "candidate" | "item" | "create";
type ItemTypeValue = (typeof ITEM_TYPE_OPTIONS)[number]["value"];
type CreateItemDraft = {
	title?: string;
	summary?: string;
	location?: string;
	itemType?: ItemTypeValue;
	actionability?: "action" | "fyi";
	allDay?: boolean;
	startAt?: number;
	endAt?: number;
	dueAt?: number;
};

type MessageContext = {
	subject?: string;
	fromName?: string;
	fromAddress?: string;
	receivedAt: number;
	snippet?: string;
} | null;

type DrawerRecord = {
	id: string;
	mode: DrawerMode;
	updatedAt: number;
	actionability: "action" | "fyi";
	itemType: ItemTypeValue;
	title: string;
	summary?: string;
	location?: string;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	message: MessageContext;
	confidenceScore?: number;
	requiresReview?: boolean;
	evidenceText?: string;
};

type ItemDrawerData = {
	_id: Id<"items">;
	updatedAt: number;
	actionability: "action" | "fyi";
	type: ItemTypeValue;
	title: string;
	summary?: string;
	location?: string;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	message: MessageContext;
};

type PlanningFormState = {
	title: string;
	summary: string;
	location: string;
	itemType: ItemTypeValue;
	actionability: "action" | "fyi";
	allDay: boolean;
	startAt: string;
	endAt: string;
	dueAt: string;
};

const EMPTY_FORM: PlanningFormState = {
	title: "",
	summary: "",
	location: "",
	itemType: "task",
	actionability: "action",
	allDay: false,
	startAt: "",
	endAt: "",
	dueAt: "",
};

interface PlanningItemDrawerProps {
	mode: "candidate" | "item" | "create";
	open: boolean;
	onOpenChange: (open: boolean) => void;
	candidate?: CandidateReviewItemData | null;
	itemId?: Id<"items"> | null;
	householdId?: Id<"households">;
	initialValues?: CreateItemDraft;
}

function formatInputValue(timestamp: number | undefined, allDay: boolean): string {
	if (timestamp === undefined) return "";
	const date = new Date(timestamp);
	const pad = (value: number) => String(value).padStart(2, "0");
	const yyyy = date.getFullYear();
	const mm = pad(date.getMonth() + 1);
	const dd = pad(date.getDate());
	if (allDay) return `${yyyy}-${mm}-${dd}`;
	const hh = pad(date.getHours());
	const min = pad(date.getMinutes());
	return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

function parseInputValue(value: string, allDay: boolean): number | null {
	if (!value) return null;
	if (allDay) {
		const [year, month, day] = value.split("-").map(Number);
		if (!year || !month || !day) return null;
		return new Date(year, month - 1, day).getTime();
	}
	const timestamp = new Date(value).getTime();
	return Number.isNaN(timestamp) ? null : timestamp;
}

function createRecordFromCandidate(
	candidate: CandidateReviewItemData,
): DrawerRecord {
	return {
		id: candidate._id,
		mode: "candidate",
		updatedAt: candidate.updatedAt,
		actionability: candidate.actionability,
		itemType: candidate.itemType as ItemTypeValue,
		title: candidate.title,
		summary: candidate.summary,
		location: candidate.location,
		dueAt: candidate.dueAt,
		startAt: candidate.startAt,
		endAt: candidate.endAt,
		allDay: candidate.allDay,
		message: candidate.message,
		confidenceScore: candidate.confidenceScore,
		requiresReview: candidate.requiresReview,
		evidenceText: candidate.evidenceText,
	};
}

function createRecordFromItem(
	item: ItemDrawerData | null | undefined,
): DrawerRecord | null {
	if (!item) return null;
	return {
		id: item._id,
		mode: "item",
		updatedAt: item.updatedAt,
		actionability: item.actionability,
		itemType: item.type,
		title: item.title,
		summary: item.summary,
		location: item.location,
		dueAt: item.dueAt,
		startAt: item.startAt,
		endAt: item.endAt,
		allDay: item.allDay,
		message: item.message,
	};
}

function createRecordFromDraft(draft: CreateItemDraft | undefined): DrawerRecord {
	return {
		id: "create",
		mode: "create",
		updatedAt: 0,
		actionability: draft?.actionability ?? "action",
		itemType: draft?.itemType ?? "task",
		title: draft?.title ?? "",
		summary: draft?.summary,
		location: draft?.location,
		dueAt: draft?.dueAt,
		startAt: draft?.startAt,
		endAt: draft?.endAt,
		allDay: draft?.allDay,
		message: null,
	};
}

function createFormState(record: DrawerRecord): PlanningFormState {
	const allDay = record.allDay ?? false;
	return {
		title: record.title,
		summary: record.summary ?? "",
		location: record.location ?? "",
		itemType: record.itemType,
		actionability: record.actionability,
		allDay,
		startAt: formatInputValue(record.startAt, allDay),
		endAt: formatInputValue(record.endAt, allDay),
		dueAt: formatInputValue(record.dueAt, allDay),
	};
}

function formStatesMatch(a: PlanningFormState, b: PlanningFormState) {
	return (
		a.title === b.title &&
		a.summary === b.summary &&
		a.location === b.location &&
		a.itemType === b.itemType &&
		a.actionability === b.actionability &&
		a.allDay === b.allDay &&
		a.startAt === b.startAt &&
		a.endAt === b.endAt &&
		a.dueAt === b.dueAt
	);
}

export const PlanningItemDrawer = ({
	mode,
	open,
	onOpenChange,
	candidate = null,
	itemId = null,
	householdId,
	initialValues,
}: PlanningItemDrawerProps) => {
	const item = useQuery(api.items.getById, mode === "item" && itemId ? { itemId } : "skip") as
		| ItemDrawerData
		| null
		| undefined;
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const flagCandidate = useMutation(api.ingestion.flagCandidate);
	const createItem = useMutation(api.items.create);
	const updateItem = useMutation(api.items.update);
	const dismissItem = useMutation(api.items.dismiss);

	const [form, setForm] = useState<PlanningFormState>(EMPTY_FORM);
	const [actionError, setActionError] = useState<string | null>(null);
	const [flagCategory, setFlagCategory] = useState<string | null>(null);
	const [flagComment, setFlagComment] = useState("");
	const [showFlagForm, setShowFlagForm] = useState(false);
	const [inflightAction, setInflightAction] = useState<string | null>(null);
	const [saveMessage, setSaveMessage] = useState<string | null>(null);

	const record = useMemo(() => {
		if (mode === "create") return createRecordFromDraft(initialValues);
		if (candidate) return createRecordFromCandidate(candidate);
		return createRecordFromItem(item);
	}, [candidate, initialValues, item, mode]);
	const recordVersion =
		mode === "create"
			? `create:${JSON.stringify(initialValues ?? null)}`
			: record
				? `${record.mode}:${record.id}:${record.updatedAt}`
				: null;
	const baseForm = useMemo(() => (record ? createFormState(record) : EMPTY_FORM), [record]);
	const isDirty = record ? !formStatesMatch(form, baseForm) : false;

	useEffect(() => {
		if (!open || !record) return;
		setForm(createFormState(record));
		setActionError(null);
		setSaveMessage(null);
		setInflightAction(null);
		setShowFlagForm(false);
		setFlagCategory(null);
		setFlagComment("");
	}, [open, recordVersion, record]);

	useEffect(() => {
		if (mode === "item" && open && itemId && item === null) {
			onOpenChange(false);
		}
	}, [item, itemId, mode, onOpenChange, open]);

	const handleOpenChange = (next: boolean) => {
		if (!next) {
			setActionError(null);
			setSaveMessage(null);
			setInflightAction(null);
			setShowFlagForm(false);
			setFlagCategory(null);
			setFlagComment("");
		}
		onOpenChange(next);
	};

	const updateField = <K extends keyof PlanningFormState>(
		key: K,
		value: PlanningFormState[K],
	) => {
		setForm((current) => ({ ...current, [key]: value }));
		setActionError(null);
		setSaveMessage(null);
	};

	const handleAllDayChange = (checked: boolean) => {
		setForm((current) => {
			const startAt = parseInputValue(current.startAt, current.allDay);
			const endAt = parseInputValue(current.endAt, current.allDay);
			const dueAt = parseInputValue(current.dueAt, current.allDay);
			return {
				...current,
				allDay: checked,
				startAt: formatInputValue(startAt ?? undefined, checked),
				endAt: formatInputValue(endAt ?? undefined, checked),
				dueAt: formatInputValue(dueAt ?? undefined, checked),
			};
		});
		setActionError(null);
		setSaveMessage(null);
	};

	const buildPayload = () => {
		const title = form.title.trim();
		const summary = form.summary.trim();
		const location = form.location.trim();
		const startAt = parseInputValue(form.startAt, form.allDay);
		const endAt = parseInputValue(form.endAt, form.allDay);
		const dueAt = parseInputValue(form.dueAt, form.allDay);

		if (!title) {
			throw new Error("Title is required.");
		}
		if (endAt !== null && startAt === null) {
			throw new Error("End time requires a start time.");
		}
		if (startAt !== null && endAt !== null && endAt < startAt) {
			throw new Error("End time must be after the start time.");
		}

		return {
			title,
			summary: summary || null,
			location: location || null,
			itemType: form.itemType,
			type: form.itemType,
			actionability: form.actionability,
			allDay: form.allDay ? true : null,
			startAt,
			endAt,
			dueAt,
		};
	};

	const saveCandidateChanges = async () => {
		if (!candidate) return false;
		const payload = buildPayload();
		await updateCandidate({
			candidateId: candidate._id,
			title: payload.title,
			summary: payload.summary,
			location: payload.location,
			itemType: payload.itemType,
			actionability: payload.actionability,
			allDay: payload.allDay,
			startAt: payload.startAt,
			endAt: payload.endAt,
			dueAt: payload.dueAt,
		});
		return true;
	};

	const saveItemChanges = async () => {
		if (!itemId) return false;
		const payload = buildPayload();
		await updateItem({
			itemId,
			title: payload.title,
			summary: payload.summary,
			location: payload.location,
			type: payload.type,
			actionability: payload.actionability,
			allDay: payload.allDay,
			startAt: payload.startAt,
			endAt: payload.endAt,
			dueAt: payload.dueAt,
		});
		return true;
	};

	const createManualItem = async () => {
		if (!householdId) return false;
		const payload = buildPayload();
		await createItem({
			householdId,
			title: payload.title,
			summary: payload.summary,
			location: payload.location,
			type: payload.type,
			actionability: payload.actionability,
			allDay: payload.allDay,
			startAt: payload.startAt,
			endAt: payload.endAt,
			dueAt: payload.dueAt,
		});
		return true;
	};

	const runAction = async (name: string, action: () => Promise<void>) => {
		setInflightAction(name);
		setActionError(null);
		setSaveMessage(null);
		try {
			await action();
		} catch (error) {
			setActionError(
				error instanceof Error ? error.message : "Something went wrong.",
			);
		} finally {
			setInflightAction(null);
		}
	};

	const confidencePercent =
		record?.confidenceScore !== undefined
			? Math.round(record.confidenceScore * 100)
			: null;

	if (
		(mode === "candidate" && candidate === null) ||
		(mode === "item" && itemId === null) ||
		(mode === "create" && householdId === undefined)
	) {
		return null;
	}

	const drawerTitle =
		mode === "create"
			? "New item"
			: record?.title ?? "Loading item";
	const drawerDescription =
		mode === "candidate"
			? "Review, refine, and approve this extracted item."
			: mode === "item"
				? "Edit or dismiss this planning item."
				: "Create a planning item for your household.";

	return (
		<Sheet open={open} onOpenChange={handleOpenChange}>
			<SheetContent>
				<SheetHeader>
					<div className="flex items-center justify-between gap-4">
						<div className="pr-8">
							<SheetTitle className="font-headline text-[22px] text-[var(--on-surface)] leading-snug">
								{drawerTitle}
							</SheetTitle>
							<p className="mt-2 text-sm text-[var(--on-surface-variant)]">
								{drawerDescription}
							</p>
						</div>
						<SheetClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="18"
								height="18"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<title>Close</title>
								<path d="M18 6 6 18" />
								<path d="m6 6 12 12" />
							</svg>
							<span className="sr-only">Close</span>
						</SheetClose>
					</div>
				</SheetHeader>

				<SheetBody>
					{mode === "item" && item === undefined ? (
						<div className="py-12 text-sm text-[var(--solenne-text-muted)]">
							Loading item details...
						</div>
					) : record ? (
						<div className="flex flex-col gap-6 pb-2">
							{confidencePercent !== null && (
								<div className="flex flex-col gap-1.5">
									<span className="font-body text-[11px] uppercase tracking-widest text-[var(--solenne-text-muted)]">
										Confidence
									</span>
									<div className="flex items-center gap-2.5">
										<div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--muted)]">
											<div
												className="h-full rounded-full"
												style={{
													width: `${confidencePercent}%`,
													background:
														confidencePercent >= 65
															? "var(--solenne-green)"
															: "var(--solenne-amber)",
												}}
											/>
										</div>
										<span className="font-mono text-[12px] font-semibold text-[var(--solenne-text-muted)]">
											{confidencePercent}%
										</span>
									</div>
								</div>
							)}

							<div className="grid gap-4">
								<div className="grid gap-1.5">
									<label
										htmlFor="planning-item-title"
										className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
									>
										Title
									</label>
									<Input
										id="planning-item-title"
										value={form.title}
										onChange={(event) => updateField("title", event.target.value)}
									/>
								</div>

								<div className="grid gap-1.5">
									<label
										htmlFor="planning-item-summary"
										className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
									>
										Description
									</label>
									<textarea
										id="planning-item-summary"
										value={form.summary}
										onChange={(event) => updateField("summary", event.target.value)}
										rows={4}
										className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
									/>
								</div>

								<div className="grid gap-4 sm:grid-cols-2">
									<div className="grid gap-1.5">
										<label className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]">
											Type
										</label>
										<Select
											value={form.itemType}
											onValueChange={(value) =>
												updateField("itemType", value as ItemTypeValue)
											}
										>
											<SelectTrigger className="w-full">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{ITEM_TYPE_OPTIONS.map((option) => (
													<SelectItem key={option.value} value={option.value}>
														{option.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>

									<div className="grid gap-1.5">
										<label className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]">
											Category
										</label>
										<Select
											value={form.actionability}
											onValueChange={(value) =>
												updateField("actionability", value as "action" | "fyi")
											}
										>
											<SelectTrigger className="w-full">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{ACTIONABILITY_OPTIONS.map((option) => (
													<SelectItem key={option.value} value={option.value}>
														{option.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
								</div>

								<div className="grid gap-1.5">
									<label
										htmlFor="planning-item-location"
										className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
									>
										Location
									</label>
									<Input
										id="planning-item-location"
										value={form.location}
										onChange={(event) => updateField("location", event.target.value)}
									/>
								</div>

								<label className="flex items-center gap-2 text-sm text-[var(--on-surface)]">
									<input
										type="checkbox"
										checked={form.allDay}
										onChange={(event) => handleAllDayChange(event.target.checked)}
									/>
									All-day item
								</label>

								<div className="grid gap-4 sm:grid-cols-2">
									<div className="grid gap-1.5">
										<label
											htmlFor="planning-item-start"
											className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
										>
											Start
										</label>
										<Input
											id="planning-item-start"
											type={form.allDay ? "date" : "datetime-local"}
											value={form.startAt}
											onChange={(event) =>
												updateField("startAt", event.target.value)
											}
										/>
									</div>

									<div className="grid gap-1.5">
										<label
											htmlFor="planning-item-end"
											className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
										>
											End
										</label>
										<Input
											id="planning-item-end"
											type={form.allDay ? "date" : "datetime-local"}
											value={form.endAt}
											onChange={(event) =>
												updateField("endAt", event.target.value)
											}
										/>
									</div>
								</div>

								<div className="grid gap-1.5">
									<label
										htmlFor="planning-item-due"
										className="text-[11px] font-medium uppercase tracking-widest text-[var(--solenne-text-muted)]"
									>
										Due
									</label>
									<Input
										id="planning-item-due"
										type={form.allDay ? "date" : "datetime-local"}
										value={form.dueAt}
										onChange={(event) => updateField("dueAt", event.target.value)}
									/>
								</div>
							</div>

							{record.message && (
								<div className="flex flex-col gap-1.5">
									<span className="font-body text-[11px] uppercase tracking-widest text-[var(--solenne-text-muted)]">
										Source message
									</span>
									<div className="rounded-lg bg-[var(--surface-container-low)] p-4">
										{record.message.subject && (
											<p className="text-sm font-semibold text-[var(--on-surface)]">
												{record.message.subject}
											</p>
										)}
										<div className="mt-2 flex flex-col gap-0.5 text-[11px] font-mono text-[var(--solenne-text-muted)]">
											{record.message.fromName && (
												<span>
													From: {record.message.fromName}
													{record.message.fromAddress &&
														` <${record.message.fromAddress}>`}
												</span>
											)}
											<span>
												{new Date(record.message.receivedAt).toLocaleString(
													"en-US",
													{
														weekday: "short",
														month: "short",
														day: "numeric",
														hour: "numeric",
														minute: "2-digit",
													},
												)}
											</span>
										</div>
										{record.message.snippet && (
											<p className="mt-3 text-xs leading-relaxed text-[var(--on-surface-variant)]">
												{record.message.snippet}
											</p>
										)}
									</div>
								</div>
							)}

							{record.evidenceText && (
								<div className="flex flex-col gap-1.5">
									<span className="font-body text-[11px] uppercase tracking-widest text-[var(--solenne-text-muted)]">
										Extracted from
									</span>
									<blockquote className="rounded-lg border-l-4 border-[var(--primary)] bg-[var(--surface-container-highest)]/40 p-4 text-sm italic leading-relaxed text-[var(--on-surface-variant)]">
										"{record.evidenceText}"
									</blockquote>
								</div>
							)}

							{mode === "candidate" && showFlagForm && (
								<div className="rounded-xl border border-[var(--outline-variant)]/30 bg-[var(--surface-container-low)] p-4">
									<p className="text-sm font-medium text-[var(--on-surface)]">
										Flag as incorrect
									</p>
									<div className="mt-3 flex flex-wrap gap-2">
										{FLAG_CATEGORIES.map((category) => (
											<button
												key={category.value}
												type="button"
												onClick={() =>
													setFlagCategory((current) =>
														current === category.value ? null : category.value,
													)
												}
												className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
													flagCategory === category.value
														? "bg-[var(--solenne-terracotta)] text-white"
														: "bg-[var(--background)] text-[var(--on-surface-variant)]"
												}`}
											>
												{category.label}
											</button>
										))}
									</div>
									<textarea
										value={flagComment}
										onChange={(event) => setFlagComment(event.target.value)}
										rows={3}
										placeholder="Add context for the team"
										className="mt-3 min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
									/>
									<div className="mt-3 flex gap-2">
										<button
											type="button"
											disabled={inflightAction !== null}
											onClick={() =>
												runAction("flag", async () => {
													if (!candidate) return;
													await flagCandidate({
														candidateId: candidate._id,
														category: flagCategory ?? undefined,
														comment: flagComment.trim() || undefined,
													});
													onOpenChange(false);
												})
											}
											className="flex-1 rounded-lg bg-[var(--solenne-terracotta)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
										>
											{inflightAction === "flag" ? "Submitting..." : "Submit Flag"}
										</button>
										<button
											type="button"
											disabled={inflightAction !== null}
											onClick={() => setShowFlagForm(false)}
											className="rounded-lg px-3 py-2 text-sm text-[var(--on-surface-variant)]"
										>
											Cancel
										</button>
									</div>
								</div>
							)}

							{actionError && (
								<p className="text-sm text-[var(--solenne-terracotta)]">
									{actionError}
								</p>
							)}
							{saveMessage && (
								<p className="text-sm text-[var(--solenne-green)]">{saveMessage}</p>
							)}
						</div>
					) : null}
				</SheetBody>

				<SheetFooter className="flex-col">
					{mode === "candidate" ? (
						<>
							<div className="flex w-full gap-2">
								<button
									type="button"
									disabled={inflightAction !== null || !record}
									onClick={() =>
										runAction("save", async () => {
											await saveCandidateChanges();
											setSaveMessage("Changes saved.");
										})
									}
									className="flex-1 rounded-lg border border-[var(--outline-variant)] px-3 py-2 text-sm font-medium text-[var(--on-surface)] disabled:opacity-50"
								>
									{inflightAction === "save" ? "Saving..." : "Save changes"}
								</button>
								<button
									type="button"
									disabled={inflightAction !== null || !record}
									onClick={() =>
										runAction("approve", async () => {
											if (!candidate) return;
											if (isDirty) {
												await saveCandidateChanges();
											}
											await approveCandidate({ candidateId: candidate._id });
											onOpenChange(false);
										})
									}
									className="flex-1 rounded-lg bg-[var(--solenne-sage)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
								>
									{inflightAction === "approve" ? "Approving..." : "Approve"}
								</button>
								<button
									type="button"
									disabled={inflightAction !== null || !candidate}
									onClick={() =>
										runAction("dismiss", async () => {
											if (!candidate) return;
											await dismissCandidate({ candidateId: candidate._id });
											onOpenChange(false);
										})
									}
									className="flex-1 rounded-lg px-3 py-2 text-sm font-medium text-[var(--on-surface-variant)] disabled:opacity-50"
								>
									{inflightAction === "dismiss" ? "Dismissing..." : "Dismiss"}
								</button>
							</div>
							{!showFlagForm && (
								<button
									type="button"
									disabled={inflightAction !== null}
									onClick={() => setShowFlagForm(true)}
									className="self-center text-xs text-[var(--solenne-text-muted)] disabled:opacity-50"
								>
									Flag as incorrect
								</button>
							)}
						</>
					) : mode === "item" ? (
						<div className="flex w-full gap-2">
							<button
								type="button"
								disabled={inflightAction !== null || !record}
								onClick={() =>
									runAction("save", async () => {
										await saveItemChanges();
										onOpenChange(false);
									})
								}
								className="flex-1 rounded-lg bg-[var(--solenne-sage)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
							>
								{inflightAction === "save" ? "Saving..." : "Save changes"}
							</button>
							<button
								type="button"
								disabled={inflightAction !== null || !itemId}
								onClick={() =>
									runAction("delete", async () => {
										if (!itemId) return;
										await dismissItem({ itemId });
										onOpenChange(false);
									})
								}
								className="flex-1 rounded-lg border border-[var(--solenne-terracotta)] px-3 py-2 text-sm font-medium text-[var(--solenne-terracotta)] disabled:opacity-50"
							>
								{inflightAction === "delete" ? "Deleting..." : "Delete item"}
							</button>
						</div>
					) : (
						<div className="flex w-full gap-2">
							<button
								type="button"
								disabled={inflightAction !== null || !record}
								onClick={() =>
									runAction("create", async () => {
										await createManualItem();
										onOpenChange(false);
									})
								}
								className="flex-1 rounded-lg bg-[var(--solenne-sage)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
							>
								{inflightAction === "create" ? "Creating..." : "Create item"}
							</button>
						</div>
					)}
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
};
