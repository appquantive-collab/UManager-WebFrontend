import { useRef, useState, type ReactNode, type RefObject } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Copy, FileText, House, LoaderCircle, Mic, Package, Paperclip, ReceiptText, SendHorizontal, Sparkles, Square, TrendingUp, UserPlus, Volume2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BrandIcon } from "../layout/BrandIcon";
import { useAuthStore } from "../../lib/auth-store";
import { getProfile } from "../../lib/auth-api";
import { replyMatchesLanguage, waitingSteps, type AiChatMessage } from "../../lib/ai-chat-api";
import { voiceOutputSupported, voiceRecordingSupported } from "../../lib/speech";
import { greetingName } from "../../lib/format";
import { useAiPageCopy } from "./ai-page-copy";

interface AiPageViewProps {
  messages: AiChatMessage[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  busy: boolean;
  pendingText: string | null;
  greeting: string | null;
  input: string;
  onInput: (text: string) => void;
  onSend: (text?: string) => void;
  scrollRef: RefObject<HTMLDivElement | null>;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  enterSends: boolean;
  renderAnswer: (message: AiChatMessage) => ReactNode;
  onCopy: (text: string) => void;
  onSpeak: (message: AiChatMessage) => void;
  speakingId: string | null;
  transcribing: boolean;
  recording: boolean;
  recordingTimer: ReactNode;
  onCancelRecording: () => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  waitingForTap: boolean;
  /** A photo / PDF picked for Munshi to read. */
  onAttach: (file: File) => void;
  uploading: boolean;
}

/** The photo / PDF on a user's message. */
function AttachmentView({ message }: { message: AiChatMessage }) {
  const { t } = useTranslation();
  const file = message.attachment;
  if (!file) return null;
  return <a href={file.url} target="_blank" rel="noreferrer" className="mb-1 block">
    {file.mime?.startsWith("image/")
      ? <img src={file.url} alt={file.name ?? t("ai.chat.file")} className="max-h-60 w-full max-w-64 rounded-xl object-cover" loading="lazy" />
      : <span className="flex items-center gap-2 rounded-xl bg-black/10 px-3 py-2 text-sm font-semibold"><FileText size={18} aria-hidden="true" /><span className="min-w-0 truncate">{file.name ?? "PDF"}</span></span>}
  </a>;
}

/** Munshi's reply ends with a question (emoji after the "?" allowed). */
export function asksQuestion(text: string): boolean {
  return /[?？؟]$/u.test(text.trim().replace(/[\s\p{Extended_Pictographic}\uFE0F\u200D]+$/u, ""));
}

export function AiPageView(props: AiPageViewProps) {
  const { t, i18n } = useTranslation();
  const copy = useAiPageCopy();
  const fileRef = useRef<HTMLInputElement>(null);
  const name = greetingName(useAuthStore((state) => state.user?.name)) || undefined;
  // A new account (its first two sign-ins) has no sales or khata yet: welcome it and suggest
  // first steps instead of questions about data it doesn't have.
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: getProfile, staleTime: 60_000 });
  const isNew = Boolean(profile?.showFeatureTour);
  const prompts = isNew ? copy.newPrompts : copy.prompts;
  const [expanded, setExpanded] = useState(false);
  const { messages, busy, pendingText, input, recording, transcribing } = props;
  const empty = messages.length === 0 && !pendingText;
  const last = messages[messages.length - 1];
  const matchingLanguage = replyMatchesLanguage(last, i18n.resolvedLanguage ?? "en");
  const replies = last?.role === "assistant" && matchingLanguage ? last.quickReplies ?? [] : [];
  // Only the AI's own follow-ups for this answer: never a fixed list, and none when Munshi
  // has just asked something (the person should answer it, not tap something else).
  const followUps = last?.role === "assistant" && matchingLanguage && !asksQuestion(last.content) ? last.followUps ?? [] : [];
  // A list still waiting: one tap says "haan", "sab kar do" or "chhodo" (same as saying it).
  const waiting = matchingLanguage ? waitingSteps(last) : 0;
  const stepChips = waiting ? [t("ai.workflow.chips.yes"), ...(waiting > 1 ? [t("ai.workflow.chips.all")] : []), t("ai.workflow.chips.skip")] : [];
  const chips = replies.length ? replies : stepChips.length ? stepChips : followUps;
  const promptIcons = isNew ? [ReceiptText, Package, UserPlus] : [TrendingUp, ReceiptText, Package];

  return <div className="vm-ai-chat">
    <div ref={props.scrollRef} className="vm-ai-conversation" role="log" aria-label={t("nav.ai")} aria-live="polite" aria-busy={busy || props.loading}>
      {props.error && <div className="vm-ai-history-error" role="alert"><p>{copy.historyError}</p><button type="button" onClick={props.onRetry}>{copy.retry}</button></div>}
      {empty ? <>
        <article className="vm-ai-welcome">
          <header><div className="vm-ai-assistant"><BrandIcon className="vm-ai-avatar" /><div><strong>Munshi AI</strong><small>{copy.knows}</small></div></div>
            <span className="vm-ai-online">{!props.error && !props.loading && <i aria-hidden="true" />}{props.loading ? copy.loading : props.error ? copy.unavailable : copy.online}</span>
          </header>
          <h1>{copy.greeting}{name ? ` ${name}${copy.honorific}` : ""}! {isNew ? `🙏 ${copy.newWelcome}` : copy.welcome}</h1><p>{isNew ? copy.newDescription : copy.description}</p>
        </article>
        <section className="vm-ai-starters" aria-labelledby="vm-ai-starters-heading">
          <header><div><h2 id="vm-ai-starters-heading">{copy.suggestions}</h2><p>{copy.suggestionsDescription}</p></div><button className="vm-ai-more" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? copy.less : copy.more}</button></header>
          <div className="vm-ai-prompts">{prompts.slice(0, expanded ? 6 : 3).map((prompt, index) => {
            const Icon = promptIcons[index % promptIcons.length];
            return <button key={prompt} type="button" disabled={busy} onClick={() => props.onSend(prompt)}><span className="vm-ai-prompt-icon"><Icon size={18} aria-hidden="true" /></span><span>{prompt}</span><ArrowRight size={17} aria-hidden="true" /></button>;
          })}</div>
        </section>
        {props.greeting?.split("\n\n").map(part => <p key={part} className="vm-ai-return-greeting">{part}</p>)}
      </> : <>
        <header className="sr-only"><h1>Munshi AI</h1><p>{copy.subtitle}</p></header>
        {messages.map(message => message.role === "user" ? <div key={message._id} data-ai-msg={message._id} className="vm-ai-user"><div className="vm-ai-user-bubble"><AttachmentView message={message} />{message.attachment && message.content.startsWith("📎") ? null : <p>{message.content}</p>}<div className="vm-ai-user-meta"><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time><Check size={12} aria-hidden="true" /></div></div></div> :
          <article key={message._id} data-ai-msg={message._id} data-ai-role="assistant" className="vm-ai-answer">
            <BrandIcon className="vm-ai-answer-avatar" />
            <div className="vm-ai-assistant-content">
            <header className="sr-only">{copy.answer}</header>
            <div className="vm-ai-answer-body">{props.renderAnswer(message)}</div>
            <footer>
              <time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
              <div>{voiceOutputSupported && <button type="button" onClick={() => props.onSpeak(message)} aria-label={t(props.speakingId === message._id ? "welcomeChat.voice.stop" : "welcomeChat.voice.replay")} aria-pressed={props.speakingId === message._id}>{props.speakingId === message._id ? <Square size={14} fill="currentColor" aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}</button>}
                <button type="button" onClick={() => props.onCopy(message.content)} aria-label={t("ai.chat.copy")}><Copy size={16} aria-hidden="true" /></button></div>
            </footer>
            </div>
          </article>)}
        {props.greeting?.split("\n\n").map(part => <p key={part} className="vm-ai-return-greeting">{part}</p>)}
        {pendingText && <div className="vm-ai-user vm-ai-user--pending"><div className="vm-ai-user-bubble"><p>{pendingText}</p><div className="vm-ai-user-meta"><LoaderCircle size={12} className="animate-spin" aria-hidden="true" /></div></div></div>}
        {busy && <div className="vm-ai-thinking" role="status"><LoaderCircle size={17} className="animate-spin" aria-hidden="true" />{t("ai.aiChatPanel.thinking")}</div>}
      </>}
    </div>
    <div className="vm-ai-composer-area">
      {/* Quick replies / follow-ups: one swipeable row right above the box you type in. */}
      {!empty && !busy && !pendingText && chips.length > 0 && <div className="vm-ai-follow-ups" aria-label={t(replies.length || stepChips.length ? "ai.workflow.quickReplies" : "ai.chat.suggestionsLabel", { defaultValue: copy.suggestions })}>
        {chips.map(text => <button key={text} type="button" onClick={() => props.onSend(text)}>{!replies.length && <Sparkles size={13} aria-hidden="true" />}{text}</button>)}
      </div>}
      {props.waitingForTap && <p className="vm-ai-hear-hint"><Volume2 size={14} aria-hidden="true" />{t("ai.chat.tapToHear")}</p>}
      <div className="vm-ai-composer-row">
      <Link to="/app" className="vm-ai-home" aria-label={t("nav.bottom.home")} title={t("nav.bottom.home")}><House size={20} aria-hidden="true" /></Link>
      <div className="vm-ai-composer">
        {recording ? <>
          <button type="button" className="vm-ai-mic" onClick={props.onCancelRecording} aria-label={t("ai.chat.cancelRecording")}><X size={18} aria-hidden="true" /></button>
          <div className="vm-ai-recording" role="status"><i aria-hidden="true" />{props.recordingTimer}<span>{t("ai.chat.recordingHint")}</span></div>
          <button type="button" className="vm-ai-send" onClick={props.onStopRecording} aria-label={t("ai.chat.stopRecording")}><Check size={20} aria-hidden="true" /></button>
        </> : <>
          {voiceRecordingSupported && <button type="button" className="vm-ai-mic" onClick={props.onStartRecording} disabled={busy || transcribing} aria-label={t("ai.chat.record")}><Mic size={18} aria-hidden="true" /></button>}
          <input ref={fileRef} type="file" accept="image/*,application/pdf" hidden onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) props.onAttach(file); }} />
          <button type="button" className="vm-ai-mic" onClick={() => fileRef.current?.click()} disabled={busy || transcribing || props.uploading} aria-label={t("ai.chat.attach")} title={t("ai.chat.attach")}>
            {props.uploading ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <Paperclip size={18} aria-hidden="true" />}
          </button>
          <textarea ref={props.textareaRef} rows={1} value={input} onChange={event => props.onInput(event.target.value)}
            onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && props.enterSends) { event.preventDefault(); props.onSend(); } }}
            placeholder={transcribing ? t("welcomeChat.voice.understanding") : copy.placeholder} aria-label={copy.placeholder} disabled={transcribing} />
          <button type="button" className="vm-ai-send" onClick={() => props.onSend()} disabled={!input.trim() || busy || transcribing} aria-label={t("ai.aiChatPanel.send")}>
            {busy || transcribing ? <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /> : <SendHorizontal size={19} aria-hidden="true" />}
          </button>
        </>}
      </div>
      </div>
    </div>
  </div>;
}
