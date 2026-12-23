import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../lib/auth-store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowUp, Check, Copy, FileText, Gauge, Loader2, Mic, Paperclip, RotateCcw, Square, Trash2, Volume2, VolumeX, X } from "lucide-react";
import clsx from "clsx";
import { Badge } from "../ui/Badge";
import { ApiError } from "../../lib/api";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import { currentLanguage } from "../../lib/i18n";
import { tapJustResumedVoice, transcribeVoice, useVoiceRecorder, useVoiceStore, voiceOutputSupported, voiceRecordingSupported } from "../../lib/speech";
import { confirmAction, dismissAction, listMessages, replyMatchesLanguage, sendMessage, uploadMunshiFile, waitingSteps, type AiChatMessage } from "../../lib/ai-chat-api";
import { mergeAiChatMessages } from "../../lib/ai-chat-cache";
import { getBilling } from "../../lib/billing-api";
import { greetingName } from "../../lib/format";
import { useStarterSetupStore } from "../../lib/starter-setup-store";
import { BillPreviewCard } from "./BillPreviewCard";
import { WorkflowCard } from "./WorkflowCard";
import { AiPageView, asksQuestion } from "./AiPageView";

// Munshi AI chat: WhatsApp-style composer (grows as you type; mic when empty,
// send when there's text), voice notes transcribed into the box for review,
// replies you can listen to or copy, optional auto-read, and suggestion chips.

function useActionLabel() {
  const { t } = useTranslation();
  return (action: NonNullable<AiChatMessage["proposedAction"]>): string => {
    if (action.type === "mark_attendance") {
      const p = action.payload as { staffName?: string; status?: string; date?: string };
      return t("ai.aiChatPanel.markAttendance", {
        staffName: p.staffName ?? t("ai.aiChatPanel.staffFallback"),
        status: String(p.status ?? "").replace("_", " "),
        date: p.date ?? "",
      });
    }
    const p = action.payload as { customerName?: string; items?: { productName: string; quantity: number }[] };
    const itemsText = (p.items ?? []).map((i) => `${i.quantity} × ${i.productName}`).join(", ");
    return t("ai.aiChatPanel.newOrderFor", {
      customerName: p.customerName ?? t("ai.aiChatPanel.customerFallback"),
      itemsText,
    });
  };
}

function ActionCard({ message }: { message: AiChatMessage }) {
  const { t } = useTranslation();
  const actionLabel = useActionLabel();
  const queryClient = useQueryClient();
  const action = message.proposedAction!;

  const confirmMutation = useMutation({
    mutationFn: () => confirmAction(message._id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ai-chat-messages"] }),
    onError: (err) => showError(err instanceof ApiError ? err.message : t("ai.aiChatPanel.couldNotConfirmAction")),
  });
  const dismissMutation = useMutation({
    mutationFn: () => dismissAction(message._id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ai-chat-messages"] }),
    onError: (err) => showError(err instanceof ApiError ? err.message : t("ai.aiChatPanel.couldNotDismissAction")),
  });

  return (
    <div className="mt-2.5 rounded-xl border border-border bg-surface p-3 shadow-card">
      <p className="text-sm font-semibold text-text">{actionLabel(action)}</p>
      {action.status === "pending" ? (
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={() => dismissMutation.mutate()}
            disabled={confirmMutation.isPending || dismissMutation.isPending}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold text-text-muted outline-none transition-colors hover:bg-surface-muted disabled:opacity-50"
          >
            <X size={14} aria-hidden="true" /> {t("ai.aiChatPanel.dismiss")}
          </button>
          <button
            type="button"
            onClick={() => confirmMutation.mutate()}
            disabled={confirmMutation.isPending || dismissMutation.isPending}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary outline-none transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {confirmMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} aria-hidden="true" />}
            {t("ai.aiChatPanel.confirm")}
          </button>
        </div>
      ) : (
        <div className="mt-2">
          <Badge tone={action.status === "confirmed" ? "success" : "neutral"}>
            {action.status === "confirmed" ? (action.resultSummary ?? t("ai.aiChatPanel.confirmed")) : t("ai.aiChatPanel.dismissed")}
          </Badge>
        </div>
      )}
    </div>
  );
}

/** Renders **bold** and simple "- " / "1. " lists from replies, safely (no HTML injection). */
/**
 * Today's Munshi AI tokens, under the chat header: used / daily, how many are
 * left, and a thin bar. Taps through to Settings → Plan. Refreshes after each reply.
 */
function AiUsageBar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data } = useQuery({ queryKey: ["billing"], queryFn: getBilling, staleTime: 30_000, retry: false });
  const usage = data?.usage;
  if (!usage) return null;
  const num = (n: number) => Math.round(n).toLocaleString("en-IN");
  const pct = usage.unlimited ? 0 : Math.min(100, Math.max(0, usage.todayPct));
  const tone = usage.unlimited ? "bg-success" : usage.exhausted || pct >= 90 ? "bg-danger" : pct >= 70 ? "bg-warning" : "bg-primary";
  return (
    <button
      type="button"
      onClick={() => navigate("/app/settings?tab=plan")}
      className="block w-full shrink-0 border-b border-border bg-surface px-4 py-2 text-start outline-none hover:bg-surface-muted focus-visible:bg-surface-muted"
      aria-label={t("ai.chat.usageAria", { left: num(usage.remainingTokens), total: num(usage.dailyTokens) })}
    >
      <span className="flex items-center justify-between gap-2 text-xs">
        <span className="flex min-w-0 items-center gap-1.5 font-semibold text-text">
          <Gauge size={14} className="shrink-0 text-icon" aria-hidden="true" />
          <span className="truncate">{t("ai.chat.usageTitle")}</span>
        </span>
        <span className="shrink-0 tabular-nums text-text-muted">
          {usage.unlimited ? (
            t("ai.chat.usageUnlimited")
          ) : usage.exhausted ? (
            <span className="font-semibold text-danger">{t("ai.chat.usageExhausted")}</span>
          ) : (
            t("ai.chat.usageLeft", { left: num(usage.remainingTokens), total: num(usage.dailyTokens) })
          )}
        </span>
      </span>
      {usage.unlimited ? null : (
        <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-surface-variant" aria-hidden="true">
          <span className={clsx("block h-full rounded-full transition-[width] duration-500", tone)} style={{ width: `${pct}%` }} />
        </span>
      )}
    </button>
  );
}

function RichText({ text, highlightAmounts = false }: { text: string; highlightAmounts?: boolean }) {
  // Emphasize currency without interpreting reply text as HTML or changing its contents.
  const amounts = (text: string) => highlightAmounts ? text.split(/(₹\s?-?\d[\d,]*(?:\.\d{1,2})?)/g).map((part, index) =>
    part.startsWith("₹") ? <mark className="vm-ai-amount" key={index}>{part}</mark> : <Fragment key={index}>{part}</Fragment>
  ) : text;
  const inline = (line: string): ReactNode[] =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <Fragment key={i}>{amounts(part)}</Fragment>
      )
    );

  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(
      <Tag key={`l${blocks.length}`} className={clsx("my-1 space-y-0.5 ps-5", list.ordered ? "list-decimal" : "list-disc")}>
        {list.items.map((item, i) => (
          <li key={i}>{inline(item)}</li>
        ))}
      </Tag>
    );
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-•*·–]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) {
        flush();
        list = { ordered, items: [] };
      }
      list.items.push((bullet ?? numbered)![1]);
      continue;
    }
    flush();
    if (line.trim()) blocks.push(<p key={`p${blocks.length}`}>{inline(line)}</p>);
  }
  flush();
  return <div className={clsx("space-y-1.5", highlightAmounts && "vm-ai-rich-text")}>{blocks}</div>;
}

function RecordingTimer({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return <span className="font-semibold tabular-nums">{`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}</span>;
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/**
 * onBack: phone full-screen mode (WhatsApp-like): a back arrow in the header,
 * room for the notch and home bar, and no footer note.
 */
export function AiChatPanel({ onBack, variant = "default" }: { onBack?: () => void; variant?: "default" | "page" } = {}) {
  const fullScreen = Boolean(onBack);
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const [pendingText, setPendingText] = useState<string | null>(null);
  // Opened after a while away (see TenantAdminLayout): Munshi greets first. Not saved; gone once you write.
  const location = useLocation();
  const routerNavigate = useNavigate();
  const ownerName = useAuthStore((state) => state.user?.name) ?? "";
  const tenantId = useAuthStore((state) => state.user?.tenantId);
  const [greeting, setGreeting] = useState<string | null>(() =>
    (location.state as { greet?: number } | null)?.greet ? (greetingName(ownerName) ? t("ai.chat.returnGreeting", { name: greetingName(ownerName) }) : t("ai.chat.returnGreetingNoName")) : null
  );
  useEffect(() => {
    if (!(location.state as { greet?: number } | null)?.greet) return;
    // Forget the greet flag, so a reload doesn't greet again.
    routerNavigate(location.pathname, { replace: true, state: null });
    if (greeting && useVoiceStore.getState().enabled) useVoiceStore.getState().speak("return-greeting", greeting, currentLanguage(), { interrupt: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // A new business: the chat opens, Munshi says hello, then says what's needed first
  // (products, customers, suppliers); 3 seconds after that the popup opens.
  const starterPhase = useStarterSetupStore((state) => state.phase);
  useEffect(() => {
    if (starterPhase !== "greet" && starterPhase !== "closed") return;
    let cancelled = false;
    const timers: number[] = [];
    const pause = (ms: number) => new Promise<void>((resolve) => timers.push(window.setTimeout(resolve, ms)));
    // Speak a line and wait till it's done (or can't play); with the voice off, give time to read.
    const say = (id: string, text: string, clip: string, readMs: number) =>
      new Promise<void>((resolve) => {
        const voice = useVoiceStore.getState();
        if (!voice.enabled) {
          timers.push(window.setTimeout(resolve, readMs));
          return;
        }
        let unsubscribe = () => {};
        const done = () => {
          unsubscribe();
          resolve();
        };
        unsubscribe = useVoiceStore.subscribe((state, previous) => {
          if (state.waitingForTap || (previous.speakingId === id && state.speakingId !== id)) done();
        });
        timers.push(window.setTimeout(done, 30_000));
        // Fixed lines play the server's saved clip (made once for every new user, no AI cost).
        voice.speak(id, text, currentLanguage(), { interrupt: true, clip });
      });
    if (starterPhase === "closed") {
      // The popup was closed: Munshi answers (skipped or done) and explains how cards work.
      const { finished, replied } = useStarterSetupStore.getState();
      if (replied) return;
      useStarterSetupStore.setState({ replied: true });
      const reply = t(finished ? "starterSetup.doneReply" : "starterSetup.skippedReply");
      const howTo = t("starterSetup.howTo");
      setGreeting((previous) => [previous, reply].filter(Boolean).join("\n\n"));
      void (async () => {
        await say("starter-reply", reply, finished ? "starter.done" : "starter.skipped", 1200);
        if (cancelled) return;
        setGreeting((previous) => [previous, howTo].filter(Boolean).join("\n\n"));
        await say("starter-howto", howTo, "starter.howTo", 0);
      })();
    } else {
      // Name-free lines, so the same saved voice clip works for every new user.
      const hello = t("starterSetup.helloNoName");
      const needed = t("starterSetup.munshiSaysNoName");
      void (async () => {
        setGreeting(hello);
        await say("starter-hello", hello, "starter.hello", 1500);
        if (cancelled) return;
        setGreeting(`${hello}\n\n${needed}`);
        await say("starter-greeting", needed, "starter.needed", 2500);
        if (cancelled) return;
        await pause(3000);
        if (!cancelled) useStarterSetupStore.getState().open();
      })();
    }
    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [starterPhase]);
  const [transcribing, setTranscribing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const voiceEnabled = useVoiceStore((state) => state.enabled);
  const setVoiceEnabled = useVoiceStore((state) => state.setEnabled);
  const speak = useVoiceStore((state) => state.speak);
  const stopSpeaking = useVoiceStore((state) => state.stop);
  const speakingId = useVoiceStore((state) => state.speakingId);
  const waitingForTap = useVoiceStore((state) => state.waitingForTap);

  const suggestions = t("ai.chat.suggestions", { returnObjects: true }) as unknown as string[];

  const messagesKey = ["ai-chat-messages", tenantId] as const;
  const messagesQuery = useQuery({
    queryKey: messagesKey,
    enabled: Boolean(tenantId),
    queryFn: async () => {
      const fresh = await listMessages();
      // A history response started before send completed can still contain an
      // older page. Merge against the cache as it stands when the read finishes.
      return mergeAiChatMessages(queryClient.getQueryData<AiChatMessage[]>(messagesKey), fresh);
    },
  });
  const messages = messagesQuery.data ?? [];

  const sendMutation = useMutation({
    mutationFn: sendMessage,
    onSuccess: (result) => {
      queryClient.setQueryData<AiChatMessage[]>(messagesKey, current =>
        mergeAiChatMessages(current, [...(result.attachmentMessage ? [result.attachmentMessage] : []), result.userMessage, result.assistantMessage])
      );
      setPendingText(null);
      // Display the saved answer immediately; speech and history reloads must
      // never be the only place a successful send's reply is delivered.
      if (useVoiceStore.getState().enabled && result?.assistantMessage?.content) {
        speak(result.assistantMessage._id, result.assistantMessage.content, currentLanguage(), { interrupt: true });
      }
      void queryClient.invalidateQueries({ queryKey: messagesKey });
      // Each answer uses tokens: keep the usage bar current.
      void queryClient.invalidateQueries({ queryKey: ["billing"] });
      // Saying "haan" can do a step (add a party, record a purchase, make a bill): refresh what it touches.
      for (const key of ["customers", "suppliers", "products", "purchases", "invoices", "stock-levels", "dashboard-summary", "orders", "staff", "departments", "expenses", "daybook"]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (err, content) => {
      setPendingText(null);
      const words = typeof content === "string" ? content : content.content ?? "";
      setInput((current) => current || words); // give the text back so nothing is lost
      // Plan / token-limit errors come back translated ("tokens used up — upgrade").
      showError(err instanceof ApiError && err.code ? errorMessage(err, t) : err instanceof ApiError ? err.message : t("ai.aiChatPanel.couldNotReachAssistant"));
    },
  });

  // Keep the newest message in view: jump straight to it when the chat opens,
  // glide to it for new messages. Cards and images can grow after the first
  // paint, so the opening jump is repeated once the layout has settled.
  const openedRef = useRef(false);
  const anchoredRef = useRef<string | null>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || messages.length === 0) return;
    if (!openedRef.current) {
      openedRef.current = true;
      el.scrollTop = el.scrollHeight;
      const settle = window.setTimeout(() => {
        el.scrollTop = el.scrollHeight;
      }, 250);
      return () => window.clearTimeout(settle);
    }
    // A long Munshi reply stays pinned at its first line, so the owner reads it
    // from the top instead of landing at the very end and losing the start.
    const nodes = el.querySelectorAll<HTMLElement>("[data-ai-msg]");
    const newest = nodes[nodes.length - 1];
    const idle = !pendingText && !sendMutation.isPending;
    if (idle && newest?.dataset.aiRole === "assistant") {
      const id = newest.dataset.aiMsg ?? "";
      if (anchoredRef.current === id) return;
      if (newest.offsetHeight > el.clientHeight - 48) {
        anchoredRef.current = id;
        const top = newest.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 8;
        el.scrollTo({ top, behavior: "smooth" });
        return;
      }
    }
    anchoredRef.current = null;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length, pendingText, sendMutation.isPending, greeting, waitingForTap]);

  // WhatsApp-style box: grows with the text up to ~6 lines, then scrolls.
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [input]);

  // ---- Photos / PDFs: Munshi reads them, asks what to do, then makes the bill / purchase ----
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const sendFile = async (file: File) => {
    if (!(file.type.startsWith("image/") || file.type === "application/pdf")) return showError(t("ai.chat.fileType"));
    if (file.size > 16 * 1024 * 1024) return showError(t("ai.chat.fileTooBig"));
    stopSpeaking();
    setGreeting(null);
    setUploading(true);
    setPendingText(`📎 ${file.name}`);
    try {
      const attachment = await uploadMunshiFile(file, file.name);
      const words = input.trim();
      setInput("");
      sendMutation.mutate({ attachment, content: words });
    } catch (err) {
      setPendingText(null);
      showError(err instanceof ApiError ? errorMessage(err, t) : t("ai.chat.uploadFailed"));
    } finally {
      setUploading(false);
    }
  };
  // "Send to Munshi" on a chat photo / PDF opens Munshi with it.
  useEffect(() => {
    const chatFile = (location.state as { chatFile?: { id: string; name?: string } } | null)?.chatFile;
    if (!chatFile?.id || !tenantId) return;
    routerNavigate(location.pathname, { replace: true, state: null });
    setGreeting(null);
    setPendingText(`📎 ${chatFile.name || t("ai.chat.file")}`);
    sendMutation.mutate({ chatMessageId: chatFile.id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, tenantId]);

  const handleSend = (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || sendMutation.isPending) return;
    stopSpeaking();
    setGreeting(null);
    setPendingText(content);
    setInput("");
    sendMutation.mutate(content);
  };

  // ---- Voice notes: record → transcribe → text box for review ----
  const recorder = useVoiceRecorder((error) =>
    showError(t(error === "denied" ? "welcomeChat.voice.micDenied" : "welcomeChat.voice.micFailed"))
  );

  const startRecording = () => {
    stopSpeaking();
    void recorder.start();
  };

  const finishRecording = async (cancel: boolean) => {
    const result = await recorder.stop(cancel);
    if (cancel || !result) return;
    if (result.durationMs < 600) {
      showError(t("ai.chat.tooShort"));
      return;
    }
    setTranscribing(true);
    try {
      const text = await transcribeVoice(result.blob, currentLanguage(), "text", { purpose: "chat", durationMs: result.durationMs });
      if (!text) {
        showError(t("welcomeChat.voice.micFailed"));
        return;
      }
      setInput((current) => (current.trim() ? `${current.trimEnd()} ${text}` : text));
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      });
    } catch (err) {
      // "Today's AI is used up" says so; anything else is "couldn't hear you".
      showError(err instanceof ApiError && err.code ? errorMessage(err, t) : t("welcomeChat.voice.micFailed"));
    } finally {
      setTranscribing(false);
    }
  };

  // ---- Mic button: hold to talk (release = done, slide left = cancel), or tap to start / tap ✓ to stop ----
  const holdRef = useRef<{ at: number; x: number; cancelled: boolean } | null>(null);
  const [holding, setHolding] = useState(false);
  const HOLD_MS = 350;
  const SLIDE_CANCEL_PX = 80;

  const micPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    if (recorder.recording) {
      holdRef.current = null; // tap-to-stop: handled on release
      return;
    }
    if (busy || transcribing) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Not fatal: release still arrives on the button in practice.
    }
    const hold = { at: Date.now(), x: e.clientX, cancelled: false };
    holdRef.current = hold;
    startRecording();
    // Only a real hold turns the button red (a quick tap shouldn't flash it).
    window.setTimeout(() => {
      if (holdRef.current === hold && !hold.cancelled) {
        setHolding(true);
        navigator.vibrate?.(12);
      }
    }, HOLD_MS);
  };

  const micPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const hold = holdRef.current;
    if (!hold || hold.cancelled || Date.now() - hold.at < HOLD_MS) return;
    if (e.clientX - hold.x < -SLIDE_CANCEL_PX) {
      hold.cancelled = true;
      setHolding(false);
      navigator.vibrate?.([10, 40, 10]);
      void finishRecording(true);
    }
  };

  const micPointerUp = () => {
    const hold = holdRef.current;
    holdRef.current = null;
    setHolding(false);
    if (!hold) {
      // Tapped ✓ while recording in tap mode.
      if (recorder.recording) void finishRecording(false);
      return;
    }
    if (hold.cancelled) return;
    // Held and let go: that's the end of what they said. A quick tap (or the mic
    // still starting, e.g. the permission prompt) keeps recording: tap ✓ to stop.
    if (Date.now() - hold.at >= HOLD_MS && recorder.recording) void finishRecording(false);
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showSuccess(t("ai.chat.copied"));
    } catch {
      showError(t("ai.chat.copyFailed"));
    }
  };

  const toggleSpeaker = () => {
    if (voiceEnabled) {
      setVoiceEnabled(false);
      return;
    }
    setVoiceEnabled(true);
    const last = [...messages].reverse().find((m) => m.role === "assistant");
    if (last) speak(last._id, last.content, currentLanguage(), { interrupt: true });
  };

  // Phones: Enter adds a new line like WhatsApp; desktop: Enter sends, Shift+Enter for a new line.
  const enterSends = typeof window !== "undefined" && !window.matchMedia("(pointer: coarse)").matches;
  const hasText = input.trim().length > 0;
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  // Only the AI's follow-ups for its last answer; none after a question Munshi asked.
  const lastFollowUps = lastAssistant && replyMatchesLanguage(lastAssistant, i18n.resolvedLanguage ?? "en") && !asksQuestion(lastAssistant.content) ? lastAssistant.followUps ?? [] : [];
  // Munshi asked a question with tap-answers: those show instead of suggestions.
  const lastAsked = Boolean(messages[messages.length - 1]?.role === "assistant" && replyMatchesLanguage(messages[messages.length - 1], i18n.resolvedLanguage ?? "en") && messages[messages.length - 1]?.quickReplies?.length);
  const busy = sendMutation.isPending;
  // Back after a while with a list still waiting: the hello reminds about it.
  const shownGreeting = greeting && waitingSteps(messages[messages.length - 1]) ? `${greeting} ${t("ai.workflow.chips.pending")}` : greeting;

  if (variant === "page") return <AiPageView
    messages={messages} loading={messagesQuery.isLoading} error={messagesQuery.isError} onRetry={() => { void messagesQuery.refetch(); }}
    busy={busy} pendingText={pendingText} greeting={shownGreeting} input={input} onInput={setInput} onSend={handleSend}
    scrollRef={scrollRef} textareaRef={textareaRef} enterSends={enterSends}
    renderAnswer={message => <><RichText text={message.content} highlightAmounts />{message.proposedAction && <ActionCard message={message} />}{Boolean(message.steps?.length) && <WorkflowCard message={message} />}{message.documents?.map(bill => <BillPreviewCard key={bill.id} bill={bill} />)}</>}
    onCopy={text => { void copy(text); }} onSpeak={message => tapJustResumedVoice() ? undefined : speakingId === message._id ? stopSpeaking() : speak(message._id, message.content, currentLanguage(), { interrupt: true })}
    speakingId={speakingId} transcribing={transcribing} recording={recorder.recording} recordingTimer={<RecordingTimer startedAt={recorder.startedAt} />}
    onCancelRecording={() => { void finishRecording(true); }} waitingForTap={waitingForTap}
    onStartRecording={startRecording} onStopRecording={() => { void finishRecording(false); }}
    onAttach={file => { void sendFile(file); }} uploading={uploading}
  />;

  return (
    <div className="flex h-full w-full min-w-0 flex-col overflow-hidden">
      {/* Header */}
      <div
        className={clsx(
          "flex items-center gap-3 border-b border-border px-4 py-3",
          fullScreen && "gap-2 bg-surface ps-1.5 pt-[max(0.75rem,env(safe-area-inset-top))] shadow-elevation-1"
        )}
      >
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label={t("ai.chat.back")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ArrowLeft size={21} aria-hidden="true" />
          </button>
        ) : null}
        <img src="/splash-munshi.webp" alt="" className="h-10 w-10 shrink-0 rounded-full border border-border object-cover object-[center_12%]" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.9375rem] font-bold leading-tight text-text">{t("brand.assistantName")}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
            {busy ? t("ai.chat.typing") : t("ai.chat.online")}
          </p>
        </div>
        {voiceOutputSupported ? (
          <button
            type="button"
            onClick={toggleSpeaker}
            aria-pressed={voiceEnabled}
            aria-label={t(voiceEnabled ? "welcomeChat.voice.speakerOff" : "welcomeChat.voice.speakerOn")}
            title={t(voiceEnabled ? "welcomeChat.voice.speakerOff" : "welcomeChat.voice.speakerOn")}
            className={clsx(
              "flex h-9 w-9 items-center justify-center rounded-full border outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
              voiceEnabled ? "border-primary text-primary" : "border-border text-icon hover:text-text"
            )}
          >
            {voiceEnabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
          </button>
        ) : null}
      </div>

      <AiUsageBar />

      {/* Messages */}
      <div
        ref={scrollRef}
        className={clsx("min-h-0 min-w-0 flex-1 space-y-3 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4", fullScreen && "bg-background px-3")}
        role="log"
        aria-live="polite"
      >
        {messagesQuery.isLoading ? (
          <div className="space-y-3" aria-busy="true">
            <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-surface-variant" />
            <div className="ms-auto h-10 w-1/2 animate-pulse rounded-2xl bg-surface-variant" />
          </div>
        ) : messages.length === 0 && !pendingText && !greeting ? (
          <div className="flex h-full flex-col items-center justify-center px-2 text-center">
            <img src="/splash-munshi.webp" alt="" className="h-16 w-16 rounded-full border border-border object-cover object-[center_12%]" />
            <p className="mt-3 text-base font-bold text-text">{t("ai.chat.welcomeTitle")}</p>
            <p className="mt-1 max-w-sm text-sm text-text-muted">{t("ai.chat.welcomeBody")}</p>
            <div className="mt-4 grid w-full max-w-md gap-2 sm:grid-cols-2">
              {(Array.isArray(suggestions) ? suggestions : []).slice(0, 6).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSend(s)}
                  className="rounded-xl border border-border bg-background px-3 py-2.5 text-start text-sm text-text outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message._id} data-ai-msg={message._id} className="flex min-w-0 justify-end">
                  <div className="min-w-0 max-w-[85%] rounded-2xl rounded-ee-md bg-primary px-3.5 py-2 text-[0.9375rem] text-on-primary shadow-elevation-1 sm:max-w-md">
                    {message.attachment ? (
                      <a href={message.attachment.url} target="_blank" rel="noreferrer" className="mb-1 block outline-none focus-visible:ring-2 focus-visible:ring-on-primary/60">
                        {message.attachment.mime?.startsWith("image/") ? (
                          <img src={message.attachment.url} alt={message.attachment.name ?? t("ai.chat.file")} className="max-h-60 w-full rounded-xl object-cover" loading="lazy" />
                        ) : (
                          <span className="flex items-center gap-2 rounded-xl bg-on-primary/15 px-3 py-2 text-sm font-semibold">
                            <FileText size={18} aria-hidden="true" />
                            <span className="min-w-0 truncate">{message.attachment.name ?? "PDF"}</span>
                          </span>
                        )}
                      </a>
                    ) : null}
                    {message.attachment && message.content.startsWith("📎") ? null : <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{message.content}</p>}
                    <p className="mt-0.5 text-end text-[0.6875rem] text-on-primary/75">{timeOf(message.createdAt)}</p>
                  </div>
                </div>
              ) : (
                <div key={message._id} data-ai-msg={message._id} data-ai-role="assistant" className="flex min-w-0 justify-start">
                  <div className="min-w-0 max-w-[88%] sm:max-w-lg">
                    <div className="min-w-0 rounded-2xl rounded-es-md border border-border bg-surface px-3.5 py-2 text-[0.9375rem] leading-relaxed text-text shadow-elevation-1 [overflow-wrap:anywhere]">
                      <RichText text={message.content} />
                      {message.proposedAction ? <ActionCard message={message} /> : null}
                      {message.steps?.length ? <WorkflowCard message={message} /> : null}
                      {message.documents?.map((bill) => <BillPreviewCard key={bill.id} bill={bill} />)}
                    </div>
                    <div className="mt-1 flex items-center gap-0.5 ps-1 text-text-muted">
                      <span className="me-1 text-[0.6875rem]">{timeOf(message.createdAt)}</span>
                      {voiceOutputSupported ? (
                        <button
                          type="button"
                          onClick={() =>
                            tapJustResumedVoice() ? undefined : speakingId === message._id ? stopSpeaking() : speak(message._id, message.content, currentLanguage(), { interrupt: true })
                          }
                          aria-label={t(speakingId === message._id ? "welcomeChat.voice.stop" : "welcomeChat.voice.replay")}
                          title={t(speakingId === message._id ? "welcomeChat.voice.stop" : "welcomeChat.voice.replay")}
                          className="flex h-8 w-8 items-center justify-center rounded-full outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
                        >
                          {speakingId === message._id ? (
                            <Square size={11} fill="currentColor" className="text-primary" aria-hidden="true" />
                          ) : (
                            <Volume2 size={15} className="text-icon" aria-hidden="true" />
                          )}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void copy(message.content)}
                        aria-label={t("ai.chat.copy")}
                        title={t("ai.chat.copy")}
                        className="flex h-8 w-8 items-center justify-center rounded-full outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <Copy size={14} className="text-icon" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            )}
            {(() => {
              const last = messages[messages.length - 1];
              const matches = last?.role === "assistant" && replyMatchesLanguage(last, i18n.resolvedLanguage ?? "en");
              const waiting = matches ? waitingSteps(last) : 0;
              // Tap-answers Munshi gave, else "haan / sab kar do / chhodo" while a list waits.
              const replies = matches && last.quickReplies?.length
                ? last.quickReplies
                : waiting
                  ? [t("ai.workflow.chips.yes"), ...(waiting > 1 ? [t("ai.workflow.chips.all")] : []), t("ai.workflow.chips.skip")]
                  : [];
              return replies.length && !pendingText && !busy ? (
                <div className="flex flex-wrap gap-2 ps-1" aria-label={t("ai.workflow.quickReplies")}>
                  {replies.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => handleSend(reply)}
                      className="min-h-10 rounded-full border border-primary/40 bg-surface px-3.5 text-sm font-semibold text-text outline-none transition-colors hover:bg-primary-container focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              ) : null;
            })()}
            {greeting ? (
              <div className="flex min-w-0 justify-start">
                <div className="min-w-0 max-w-[88%] rounded-2xl rounded-es-md border border-primary/20 bg-primary-container px-3.5 py-2 text-[0.9375rem] whitespace-pre-line leading-relaxed text-text shadow-elevation-1 sm:max-w-lg">
                  {shownGreeting}
                </div>
              </div>
            ) : null}
            {pendingText ? (
              <div className="flex justify-end">
                <div className="min-w-0 max-w-[85%] rounded-2xl rounded-ee-md bg-primary px-3.5 py-2 text-[0.9375rem] text-on-primary opacity-80 sm:max-w-md">
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{pendingText}</p>
                </div>
              </div>
            ) : null}
            {busy ? (
              <div className="flex justify-start">
                <div className="flex items-center gap-1 rounded-2xl rounded-es-md border border-border bg-surface px-4 py-3" role="status">
                  <span className="sr-only">{t("ai.aiChatPanel.thinking")}</span>
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-1.5 w-1.5 rounded-full bg-text-muted motion-safe:animate-bounce"
                      style={{ animationDelay: `${i * 140}ms` }}
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Suggestions + composer */}
      <div className={clsx("border-t border-border bg-surface px-3 pb-3 pt-2", fullScreen && "pb-[max(0.5rem,env(safe-area-inset-bottom))]")}>
        {/* Text came in (typed or spoken): clear it, or say it again from scratch. */}
        {hasText && !recorder.recording && !transcribing ? (
          <div className="mb-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setInput("")}
              className="flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-sm font-semibold text-text outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <X size={14} className="text-icon" aria-hidden="true" />
              {t("setup.work.clear")}
            </button>
            {voiceRecordingSupported ? (
              <button
                type="button"
                onClick={() => {
                  setInput("");
                  startRecording();
                }}
                disabled={busy}
                className="flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-sm font-semibold text-text outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50"
              >
                <RotateCcw size={14} className="text-icon" aria-hidden="true" />
                {t("setup.work.retry")}
              </button>
            ) : null}
          </div>
        ) : null}

        {messages.length > 0 && !hasText && !recorder.recording && !lastAsked && lastFollowUps.length > 0 ? (
          <div className="scrollbar-hide -mx-3 mb-2 flex gap-2 overflow-x-auto px-3">
            {/* Munshi's own follow-ups to its last answer (never a fixed list after an answer). */}
            {lastFollowUps.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleSend(s)}
                disabled={busy}
                className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-sm text-text outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}

        {waitingForTap ? (
          <button
            type="button"
            className="mb-2 flex min-h-9 w-full items-center justify-center gap-2 rounded-full border border-primary/40 bg-primary-container px-3 text-sm font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Volume2 size={16} aria-hidden="true" />
            {t("ai.chat.tapToHear")}
          </button>
        ) : null}

        <div className="flex items-end gap-2">
          {recorder.recording ? (
            <div className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-3xl border border-danger/30 bg-danger-container/40 px-2.5" role="status">
              <button
                type="button"
                onClick={() => void finishRecording(true)}
                aria-label={t("ai.chat.cancelRecording")}
                title={t("ai.chat.cancelRecording")}
                className="flex h-9 w-9 items-center justify-center rounded-full text-text-muted outline-none hover:text-danger focus-visible:ring-2 focus-visible:ring-danger/40"
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-danger motion-safe:animate-pulse" aria-hidden="true" />
              <RecordingTimer startedAt={recorder.startedAt} />
              <span className="min-w-0 truncate text-sm text-text-muted">{holding ? t("ai.chat.holdHint") : t("ai.chat.recordingHint")}</span>
            </div>
          ) : (
            <div className="flex min-h-12 flex-1 items-end rounded-3xl border border-border bg-background py-2 pe-4 ps-1.5 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15">
              <input
                ref={fileRef}
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void sendFile(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={busy || uploading || transcribing}
                aria-label={t("ai.chat.attach")}
                title={t("ai.chat.attach")}
                className="mb-0.5 me-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-icon outline-none transition-colors hover:bg-surface-muted hover:text-text focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-40"
              >
                {uploading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Paperclip size={18} aria-hidden="true" />}
              </button>
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && enterSends) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={transcribing ? t("welcomeChat.voice.understanding") : t("ai.chat.placeholder")}
                aria-label={t("ai.chat.placeholder")}
                disabled={transcribing}
                className="max-h-[10.5rem] w-full resize-none bg-transparent py-1.5 text-base leading-6 text-text outline-none placeholder:text-text-muted disabled:opacity-60"
              />
              {transcribing ? <Loader2 size={18} className="mb-2 ms-2 shrink-0 animate-spin text-icon" aria-hidden="true" /> : null}
            </div>
          )}

          {/* One round button, WhatsApp-style: mic when empty, send when there's text, ✓ while recording. */}
          {(hasText && !recorder.recording) || !voiceRecordingSupported ? (
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={!hasText || busy || transcribing}
              aria-label={t("ai.aiChatPanel.send")}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary outline-none transition-[transform,background-color] hover:bg-primary-hover active:scale-95 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:opacity-40"
            >
              <ArrowUp size={22} strokeWidth={2.4} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onPointerDown={micPointerDown}
              onPointerMove={micPointerMove}
              onPointerUp={micPointerUp}
              onPointerCancel={micPointerUp}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => {
                // Keyboard (Enter / Space): start, or stop and use what was said.
                if (e.detail !== 0) return;
                if (recorder.recording) void finishRecording(false);
                else startRecording();
              }}
              disabled={!recorder.recording && (busy || transcribing)}
              aria-label={recorder.recording ? t("ai.chat.stopRecording") : t("ai.chat.record")}
              title={recorder.recording ? undefined : t("ai.chat.record")}
              className={clsx(
                "flex h-12 w-12 shrink-0 touch-none select-none items-center justify-center rounded-full bg-primary text-on-primary outline-none transition-[transform,background-color] [-webkit-touch-callout:none] hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:opacity-40",
                holding ? "scale-125 bg-danger hover:bg-danger" : "active:scale-95"
              )}
            >
              {recorder.recording && !holding ? <Check size={22} strokeWidth={2.4} aria-hidden="true" /> : <Mic size={21} strokeWidth={2.2} aria-hidden="true" />}
            </button>
          )}
        </div>
        {!fullScreen ? <p className="mt-1.5 px-2 text-center text-[0.6875rem] leading-snug text-text-muted">{t("ai.chat.disclaimer")}</p> : null}
      </div>
    </div>
  );
}
