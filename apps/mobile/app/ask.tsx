import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import type { BillingWriteBlockReason } from "@solenne/constants";
import { useAction, useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	KeyboardAvoidingView,
	Platform,
	Pressable,
	Text,
	View,
} from "react-native";
import {
	initialWindowMetrics,
	SafeAreaProvider,
	SafeAreaView,
} from "react-native-safe-area-context";
import { usePlanningWriteGate } from "@/billing/usePlanningWriteGate";
import { api } from "@/convex/api";
import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { KidTagsProvider } from "@/lib/kidTags";
import { AskTranscript } from "@/screens/ask/AskTranscript";
import { useTaskNavigator } from "@/screens/useTaskNavigator";

type SendResult =
	| { status: "ok" }
	| {
			status: "capped";
			meter?: { remainingUnits: number | "unlimited" };
			reason: BillingWriteBlockReason | "usage_limit";
	  }
	| { status: "error"; code: string };

type ThreadSummary = { _id: Id<"assistantThreads"> };

// requestId only needs per-turn uniqueness for backend idempotency (not crypto
// randomness), so a timestamp + entropy token avoids a native crypto dependency.
const makeRequestId = () =>
	`${Date.now()}-${Math.random().toString(36).slice(2)}`;

// "Ask Sol" — the unified conversational surface (answers + natural-language
// task capture). Presented full-screen over the tab bar. Manual create and the
// proposal-edit flow push the /task route on top of this modal.
export default function AskScreen() {
	// A fullScreenModal is presented in its own native view controller, so the
	// root SafeAreaProvider's insets don't reach it (header collides with the
	// status bar, composer with the home indicator). A modal-local provider
	// re-measures this container's real insets; initialWindowMetrics seeds it so
	// there's no first-frame flash before the native measurement lands.
	return (
		<SafeAreaProvider initialMetrics={initialWindowMetrics}>
			<AskScreenInner />
		</SafeAreaProvider>
	);
}

function AskScreenInner() {
	const router = useRouter();
	const { openCreateTask } = useTaskNavigator();
	const { ensureCanWrite, showPrompt } = usePlanningWriteGate();

	const household = useQuery(api.households.getCurrentHousehold) as
		| { _id: Id<"households"> }
		| null
		| undefined;
	const threads = useQuery(api.assistant.listThreads) as
		| ThreadSummary[]
		| undefined;
	const createThread = useMutation(api.assistant.createThread);
	const deleteThread = useMutation(api.assistant.deleteThread);
	const sendMessage = useAction(api.assistant.sendMessage);

	const [threadId, setThreadId] = useState<Id<"assistantThreads"> | null>(null);
	const [sending, setSending] = useState(false);
	const [clearing, setClearing] = useState(false);
	const [notice, setNotice] = useState<string | null>(null);
	const creatingRef = useRef(false);
	const clearedThreadIdRef = useRef<Id<"assistantThreads"> | null>(null);

	// Ensure exactly one thread exists, then select it. createThread is idempotent
	// server-side (one thread per user+household), so this never duplicates.
	useEffect(() => {
		if (threadId !== null || threads === undefined) return;
		const available =
			clearedThreadIdRef.current === null
				? threads
				: threads.filter((thread) => thread._id !== clearedThreadIdRef.current);
		if (available.length > 0) {
			clearedThreadIdRef.current = null;
			setThreadId(available[0]._id);
			return;
		}
		if (creatingRef.current) return;
		creatingRef.current = true;
		void createThread({})
			.then((id) => {
				clearedThreadIdRef.current = null;
				creatingRef.current = false;
				setThreadId(id as Id<"assistantThreads">);
			})
			.catch(() => {
				creatingRef.current = false;
			});
	}, [createThread, threadId, threads]);

	const handleSend = async (text: string) => {
		if (threadId === null || sending) return;
		if (!ensureCanWrite("ask_message")) return;
		setSending(true);
		setNotice(null);
		trackEvent("ask_message_sent", { via: "composer" });
		try {
			const res = (await sendMessage({
				threadId,
				text,
				requestId: makeRequestId(),
			})) as SendResult;
			if (res.status === "capped") {
				trackEvent("ask_chat_capped", {});
				if (res.reason === "usage_limit") {
					setNotice(
						res.meter?.remainingUnits === "unlimited" ||
							res.meter?.remainingUnits === undefined
							? "You've reached your AI usage limit for now."
							: `You've reached your AI usage limit for now (${res.meter.remainingUnits} left).`,
					);
				} else {
					showPrompt(res.reason, "ask_message");
				}
			} else if (res.status === "error") {
				setNotice(
					res.code === "empty_input"
						? "Type a message first."
						: "Something went wrong — try again.",
				);
			}
		} catch {
			setNotice("Something went wrong — try again.");
		} finally {
			setSending(false);
		}
	};

	const performClear = async () => {
		const clearingThreadId = threadId;
		if (clearingThreadId === null) return;
		setClearing(true);
		setNotice(null);
		try {
			clearedThreadIdRef.current = clearingThreadId;
			await deleteThread({ threadId: clearingThreadId });
			creatingRef.current = true;
			setThreadId(null);
			const nextId = await createThread({});
			clearedThreadIdRef.current = null;
			setThreadId(nextId as Id<"assistantThreads">);
			trackEvent("ask_chat_cleared", {});
		} catch {
			setThreadId((current) => (current === clearingThreadId ? null : current));
			setNotice("Couldn't clear chat — try again.");
		} finally {
			creatingRef.current = false;
			setClearing(false);
		}
	};

	const handleClearChat = () => {
		if (threadId === null || sending || clearing) return;
		Alert.alert(
			"Clear this conversation?",
			"This removes chat history and pending proposals, but it won't change saved items.",
			[
				{ text: "Cancel", style: "cancel" },
				{
					text: "Clear",
					style: "destructive",
					onPress: () => void performClear(),
				},
			],
		);
	};

	const onManualCreate = () => {
		trackEvent("ask_manual_create_opened", { source: "header" });
		openCreateTask({ source: "inbox" });
	};

	return (
		<SafeAreaView className="flex-1 bg-cream" edges={["top", "bottom"]}>
			<KeyboardAvoidingView
				className="flex-1"
				behavior={Platform.OS === "ios" ? "padding" : undefined}
			>
				<View className="flex-row items-center border-b border-oat px-2 py-2">
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Close"
						hitSlop={8}
						onPress={() => router.back()}
						className="h-10 w-10 items-center justify-center"
					>
						<Feather name="x" size={22} color={solenneColors.espresso} />
					</Pressable>
					<Text className="ml-1 font-display text-[17px] text-espresso">
						Ask Sol
					</Text>
					<View className="flex-1" />
					{household ? (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="New task"
							hitSlop={8}
							onPress={onManualCreate}
							className="h-9 flex-row items-center gap-1.5 rounded-full bg-sage-light px-3"
						>
							<Feather
								name="clipboard"
								size={15}
								color={solenneColors.sageDark}
							/>
							<Text className="font-body-medium text-[13px] text-sage-dark">
								New task
							</Text>
						</Pressable>
					) : null}
					{threadId !== null ? (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="Clear conversation with Sol"
							hitSlop={8}
							disabled={clearing || sending}
							onPress={handleClearChat}
							className="ml-1 h-10 w-10 items-center justify-center"
						>
							{clearing ? (
								<ActivityIndicator
									size="small"
									color={solenneColors.espresso50}
								/>
							) : (
								<Feather
									name="trash-2"
									size={18}
									color={solenneColors.typeDeadline}
								/>
							)}
						</Pressable>
					) : null}
				</View>

				{household === undefined ? (
					<View className="flex-1 items-center justify-center">
						<ActivityIndicator color={solenneColors.sage} />
					</View>
				) : household === null ? (
					<View className="flex-1 items-center justify-center px-8">
						<Text className="font-body text-[15px] text-espresso-50 text-center">
							Create or join a household to start using Sol.
						</Text>
					</View>
				) : threadId === null ? (
					<View className="flex-1 items-center justify-center gap-3">
						<ActivityIndicator color={solenneColors.sage} />
						<Text className="font-body text-[14px] text-espresso-50">
							Starting a conversation…
						</Text>
					</View>
				) : (
					// Kid tags feed proposal-card chips and diff labels.
					<KidTagsProvider householdId={household._id}>
						<AskTranscript
							threadId={threadId}
							householdId={household._id}
							sending={sending || clearing}
							notice={notice}
							onSend={(text) => void handleSend(text)}
						/>
					</KidTagsProvider>
				)}
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}
