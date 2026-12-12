import { useCallback, useEffect, useImperativeHandle, useRef, useState, type FormEvent, type Ref } from "react";
import { Link } from "react-router-dom";
import { LoaderCircle, Mic, RotateCcw, Send, Square, Volume2, VolumeX } from "lucide-react";
import { DEMO_LIMIT, DEMO_STORAGE_KEY, DemoApiError, getDemoState, isRetryable, readSavedDemo, saveDemo, sendDemoMessage, transcribeDemoVoice, type DemoMessage, type SavedDemo } from "../../lib/landing-demo-api";
import { useVoiceRecorder, useVoiceStore, voiceRecordingSupported } from "../../lib/speech";
import { isSupportedLanguage, pickerLanguages, scriptLanguage, type SupportedLanguageCode } from "../../lib/i18n";
import "./landing-demo.css";

const LANGUAGE_KEY = "vm-demo-language";
const VOICE_KEY = "vm-demo-voice";
const LANGUAGES = ([
  { code: "hi-Latn", label: "Hinglish" },
  { code: "hi", label: "हिंदी" },
  { code: "en", label: "English" },
  { code: "pa", label: "ਪੰਜਾਬੀ" },
  { code: "gu", label: "ગુજરાતી" },
  { code: "ar", label: "العربية" },
] satisfies { code: SupportedLanguageCode; label: string }[]).filter((option) => pickerLanguages.some((ready) => ready.code === option.code));

/** What the demo says and suggests, in the visitor's chosen language (Hinglish first, like the app). */
const COPY: Record<SupportedLanguageCode, { greeting: string; suggestions: string[]; placeholder: string; thinking: string; left: (n: number) => string; listening: string; hearing: string; tapToHear: string }> = {
  "hi-Latn": {
    greeting: "Hello ji! Main aapki kaise madad kar sakta hoon?",
    suggestions: ["Aaj kitni bikri hui?", "Plan kitne ka hai?", "App kaise download karein?", "Bill kaise banta hai?", "Kiska udhaar baaki hai?", "Kya ye mere kaam ka hai?", "Kaunsa stock khatam hone wala hai?", "Free trial mein kya milta hai?", "Mera data safe hai?"],
    placeholder: "Kuch bhi poochhiye…",
    thinking: "Munshi soch rahe hain…",
    left: (n) => `${n} free message baaki`,
    listening: "Sun raha hoon… ho jaaye to stop dabaiye",
    hearing: "Aapki baat likh raha hoon…",
    tapToHear: "Munshi ko sunne ke liye tap kariye",
  },
  hi: {
    greeting: "हैलो जी! मैं आपकी कैसे मदद कर सकता हूँ?",
    suggestions: ["आज कितनी बिक्री हुई?", "प्लान कितने का है?", "ऐप कैसे डाउनलोड करें?", "बिल कैसे बनता है?", "किसका उधार बाकी है?", "क्या ये मेरे काम का है?", "कौन सा स्टॉक खत्म होने वाला है?", "फ्री ट्रायल में क्या मिलता है?", "मेरा डेटा सुरक्षित है?"],
    placeholder: "कुछ भी पूछिए…",
    thinking: "मुंशी सोच रहे हैं…",
    left: (n) => `${n} मुफ़्त मैसेज बाकी`,
    listening: "सुन रहा हूँ… बोल चुकें तो स्टॉप दबाइए",
    hearing: "आपकी बात लिख रहा हूँ…",
    tapToHear: "मुंशी को सुनने के लिए टैप करें",
  },
  en: {
    greeting: "Hello ji! How can I help you?",
    suggestions: ["How much did we sell today?", "How much does it cost?", "How do I download the app?", "How do I make a bill?", "Who has unpaid dues?", "Is it right for my shop?", "Which stock is running low?", "What do I get in the free trial?", "Is my data safe?"],
    placeholder: "Ask anything…",
    thinking: "Munshi is thinking…",
    left: (n) => `${n} free message${n === 1 ? "" : "s"} left`,
    listening: "Listening… tap stop when done",
    hearing: "Turning your voice into text…",
    tapToHear: "Tap to hear Munshi",
  },
  pa: {
    greeting: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਜੀ! ਮੈਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?",
    suggestions: ["ਅੱਜ ਕਿੰਨੀ ਵਿਕਰੀ ਹੋਈ?", "ਪਲਾਨ ਕਿੰਨੇ ਦਾ ਹੈ?", "ਐਪ ਕਿਵੇਂ ਡਾਊਨਲੋਡ ਕਰੀਏ?", "ਬਿੱਲ ਕਿਵੇਂ ਬਣਦਾ ਹੈ?", "ਕਿਸ ਦਾ ਉਧਾਰ ਬਾਕੀ ਹੈ?", "ਕੀ ਇਹ ਮੇਰੇ ਕੰਮ ਦਾ ਹੈ?", "ਕਿਹੜਾ ਸਟਾਕ ਖ਼ਤਮ ਹੋਣ ਵਾਲਾ ਹੈ?", "ਫ੍ਰੀ ਟ੍ਰਾਇਲ ਵਿੱਚ ਕੀ ਮਿਲਦਾ ਹੈ?", "ਕੀ ਮੇਰਾ ਡਾਟਾ ਸੁਰੱਖਿਅਤ ਹੈ?"],
    placeholder: "ਕੁਝ ਵੀ ਪੁੱਛੋ…",
    thinking: "ਮੁਨਸ਼ੀ ਸੋਚ ਰਹੇ ਹਨ…",
    left: (n) => `${n} ਮੁਫ਼ਤ ਸੁਨੇਹੇ ਬਾਕੀ`,
    listening: "ਸੁਣ ਰਿਹਾ ਹਾਂ… ਬੋਲ ਲਓ ਤਾਂ ਸਟਾਪ ਦਬਾਓ",
    hearing: "ਤੁਹਾਡੀ ਗੱਲ ਲਿਖ ਰਿਹਾ ਹਾਂ…",
    tapToHear: "ਮੁਨਸ਼ੀ ਨੂੰ ਸੁਣਨ ਲਈ ਟੈਪ ਕਰੋ",
  },
  gu: {
    greeting: "હેલો! હું તમારી શું મદદ કરી શકું?",
    suggestions: ["આજે કેટલું વેચાણ થયું?", "પ્લાન કેટલાનો છે?", "એપ કેવી રીતે ડાઉનલોડ કરું?", "બિલ કેવી રીતે બને?", "કોનું ઉધાર બાકી છે?", "શું આ મારા કામનું છે?", "કયો સ્ટોક ખૂટવાનો છે?", "ફ્રી ટ્રાયલમાં શું મળે?", "મારો ડેટા સુરક્ષિત છે?"],
    placeholder: "કંઈ પણ પૂછો…",
    thinking: "મુનશી વિચારી રહ્યા છે…",
    left: (n) => `${n} મફત સંદેશ બાકી`,
    listening: "સાંભળું છું… બોલી લો એટલે સ્ટોપ દબાવો",
    hearing: "તમારી વાત લખી રહ્યો છું…",
    tapToHear: "મુનશીને સાંભળવા ટૅપ કરો",
  },
  ar: {
    greeting: "مرحبًا! كيف يمكنني مساعدتك؟",
    suggestions: ["كم بعنا اليوم؟", "كم سعر الاشتراك؟", "كيف أحمّل التطبيق؟", "كيف أصدر فاتورة؟", "من عليه ديون غير مدفوعة؟", "هل يناسب متجري؟", "ما المخزون الذي يوشك على النفاد؟", "ماذا أحصل في التجربة المجانية؟", "هل بياناتي آمنة؟"],
    placeholder: "اسأل أي شيء…",
    thinking: "منشي يفكّر…",
    left: (n) => (n === 1 ? "رسالة مجانية واحدة متبقية" : `${n} رسائل مجانية متبقية`),
    listening: "أستمع… اضغط إيقاف عند الانتهاء",
    hearing: "أحوّل صوتك إلى نص…",
    tapToHear: "اضغط لسماع منشي",
  },
};

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

function savedLanguage(): SupportedLanguageCode {
  try {
    const value = localStorage.getItem(LANGUAGE_KEY);
    if (isSupportedLanguage(value)) return value;
  } catch { /* Private browsing may disable storage. */ }
  return "hi-Latn";
}

/** Munshi reads every reply aloud, like in the app, unless the visitor turned it off. */
function savedVoiceOn(): boolean {
  try { return localStorage.getItem(VOICE_KEY) !== "0"; } catch { return true; }
}

export interface LandingDemoHandle { start: () => void; }

export function LandingDemo({ startRef }: { startRef?: Ref<LandingDemoHandle> } = {}) {
  const [state, setState] = useState(readSavedDemo);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [failedQuestion, setFailedQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [restoring, setRestoring] = useState(true);
  const [transcribing, setTranscribing] = useState(false);
  const [startingMic, setStartingMic] = useState(false);
  const [language, setLanguageState] = useState<SupportedLanguageCode>(savedLanguage);
  const [voiceOn, setVoiceOnState] = useState(savedVoiceOn);
  const copy = COPY[language];
  const activeVoiceId = useVoiceStore((s) => s.speakingId);
  const waitingForTap = useVoiceStore((s) => s.waitingForTap);
  const voiceError = useVoiceStore((s) => s.error);
  const speakingId = activeVoiceId?.startsWith("demo:") ? activeVoiceId.slice(5) : null;
  const messages = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const active = useRef(true);
  const sendingRef = useRef(false);
  const requestRef = useRef<{ question: string; requestId: string } | null>(null);
  const processingVoice = useRef(false);
  const atLimit = state.used >= DEMO_LIMIT;
  const recorder = useVoiceRecorder((reason) => {
    setStartingMic(false);
    setError(reason === "denied" ? "Microphone access was denied. Allow it in your browser, or type your message below." : "Couldn’t start the microphone. You can still type your message.");
  });
  const busy = sending || restoring || transcribing || startingMic;

  const update = useCallback((next: SavedDemo) => { saveDemo(next); setState(next); }, []);
  const setVoiceOn = (next: boolean) => {
    setVoiceOnState(next);
    if (!next && useVoiceStore.getState().speakingId?.startsWith("demo:")) useVoiceStore.getState().stop();
    try { localStorage.setItem(VOICE_KEY, next ? "1" : "0"); } catch { /* ignore */ }
  };
  const setLanguage = (next: SupportedLanguageCode) => {
    setLanguageState(next);
    try { localStorage.setItem(LANGUAGE_KEY, next); } catch { /* ignore */ }
  };

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      if (useVoiceStore.getState().speakingId?.startsWith("demo:")) useVoiceStore.getState().stop();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      // Two tries: a cold start or a blip shouldn't leave the demo stuck.
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const result = await getDemoState(state.sessionId);
          if (!cancelled) update({ ...result, sessionId: state.sessionId });
          return;
        } catch {
          if (attempt === 0) await wait(1500);
        }
      }
    };
    void restore().finally(() => { if (!cancelled) setRestoring(false); });
    return () => { cancelled = true; };
    // Restore once on arrival; subsequent replies already include authoritative usage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== DEMO_STORAGE_KEY) return;
      const saved = readSavedDemo();
      if (saved.sessionId === state.sessionId) setState(saved);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [state.sessionId]);

  useEffect(() => {
    const box = messages.current;
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [state.messages, sending, error]);

  /** Munshi's voice, exactly as in the app: the same server voice for the same language. */
  const speakLanguage = (text: string): SupportedLanguageCode => scriptLanguage(text) ?? (language === "hi" || language === "hi-Latn" ? "hi-Latn" : "en");
  const speak = (id: string, text: string) => useVoiceStore.getState().speak(`demo:${id}`, text, speakLanguage(text), { interrupt: true, anonymous: true });

  useImperativeHandle(startRef, () => ({
    start() {
      const section = panel.current;
      if (section) {
        section.focus({ preventScroll: true });
        const frame = section.closest<HTMLElement>(".vm-bz-stall") ?? section;
        const headerHeight = document.querySelector(".vm-header")?.getBoundingClientRect().height ?? 0;
        window.scrollTo({ top: Math.max(0, window.scrollY + frame.getBoundingClientRect().top - headerHeight - 12), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }
      if (atLimit || recorder.recording || startingMic || transcribing || sendingRef.current) return;
      messages.current?.scrollTo({ top: 0, behavior: "instant" });
      setVoiceOn(true);
      // Use the normal server-selected voice; greeting never creates a demo turn.
      if (useVoiceStore.getState().speakingId !== `demo:greeting-${language}`) speak(`greeting-${language}`, copy.greeting);
    },
  }));

  const send = async (text: string, options: { spoken?: boolean } = {}) => {
    const question = text.trim();
    if (!question || sendingRef.current || atLimit || restoring) return;
    if (question.length > 500) { setError("Please keep your message to 500 characters."); return; }
    sendingRef.current = true;
    setSending(true);
    setPendingQuestion(question);
    setDraft("");
    setError("");
    setFailedQuestion("");
    if (useVoiceStore.getState().speakingId?.startsWith("demo:")) useVoiceStore.getState().stop();
    if (requestRef.current?.question !== question) requestRef.current = { question, requestId: crypto.randomUUID() };
    const requestId = requestRef.current.requestId;
    const lang: SupportedLanguageCode = language;
    try {
      let result: Awaited<ReturnType<typeof sendDemoMessage>> | null = null;
      // The same request ID makes retries safe: the server answers it once and never counts it twice.
      for (let attempt = 0; ; attempt++) {
        try {
          result = await sendDemoMessage({ sessionId: state.sessionId, requestId, question, lang });
          break;
        } catch (cause) {
          if (!isRetryable(cause) || attempt >= 2 || !active.current) throw cause;
          await wait(attempt === 0 ? 1200 : 2500);
        }
      }
      // Save the result even if the visitor navigated away while it was arriving.
      const next = { ...result!, sessionId: state.sessionId };
      saveDemo(next);
      if (!active.current) return;
      setState(next);
      requestRef.current = null;
      const reply = [...next.messages].reverse().find((m) => m.role === "assistant" && m.requestId === requestId);
      if ((voiceOn || options.spoken) && reply) speak(reply.requestId, reply.content);
    } catch (cause) {
      if (!active.current) return;
      if (cause instanceof DemoApiError && cause.code === "DEMO_LIMIT") {
        try { update({ ...await getDemoState(state.sessionId), sessionId: state.sessionId }); }
        catch { update({ ...state, used: DEMO_LIMIT, remaining: 0 }); }
        setDraft(question);
      } else setFailedQuestion(question);
      setError(cause instanceof Error ? cause.message : "Couldn’t send your message. Please try again.");
    } finally {
      sendingRef.current = false;
      if (active.current) { setSending(false); setPendingQuestion(""); }
    }
  };

  const stopRecording = async () => {
    if (processingVoice.current) return;
    processingVoice.current = true;
    setTranscribing(true);
    setError("");
    try {
      const clip = await recorder.stop();
      if (!clip || !active.current) return;
      const text = await transcribeDemoVoice(clip.blob, clip.durationMs, language);
      if (!active.current) return;
      setTranscribing(false);
      await send(text, { spoken: true });
    } catch (cause) {
      if (active.current) setError(cause instanceof Error ? cause.message : "Couldn’t hear that clearly. Please type your message.");
    } finally { processingVoice.current = false; if (active.current) setTranscribing(false); }
  };

  const toggleMic = async () => {
    if (recorder.recording) { await stopRecording(); return; }
    if (busy || atLimit) return;
    setStartingMic(true);
    setError("");
    if (useVoiceStore.getState().speakingId?.startsWith("demo:")) useVoiceStore.getState().stop();
    try { await recorder.start(); } finally { if (active.current) setStartingMic(false); }
  };

  useEffect(() => {
    if (!recorder.recording) return;
    const timer = window.setTimeout(() => { void stopRecording(); }, 30_000);
    return () => window.clearTimeout(timer);
    // The current recording's language and session are fixed when it starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder.recording]);

  const replay = (message: Pick<DemoMessage, "requestId" | "content">) => {
    if (speakingId === message.requestId) { useVoiceStore.getState().stop(); return; }
    speak(message.requestId, message.content);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void send(draft); };
  const speakerButton = (message: Pick<DemoMessage, "requestId" | "content">) => {
    const on = speakingId === message.requestId;
    return (
      <button type="button" className={on ? "vm-demo-speaking" : undefined} aria-label={on ? "Stop reading aloud" : "Read aloud"} onClick={() => replay(message)}>
        {on ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
      </button>
    );
  };
  // Questions not asked yet: all of them before the first message, then a short swipeable row.
  const asked = new Set(state.messages.filter((m) => m.role === "user").map((m) => m.content.trim()));
  const suggestions = copy.suggestions.filter((q) => !asked.has(q)).slice(0, state.used === 0 ? 4 : 9);
  const status = restoring ? "…" : recorder.recording ? copy.listening : transcribing ? copy.hearing : copy.left(state.remaining);

  return (
    <section ref={panel} className="vm-demo" aria-label="Try Munshi live demo" id="try-munshi" tabIndex={-1}>
      <div className="vm-demo-header">
        <div className="vm-demo-brand">
          <img src="/logo-192.png" alt="" width="40" height="40" />
          <div><strong>VoiceMunshi</strong><span><i className="vm-demo-live" aria-hidden="true" />Try it live</span></div>
          <button type="button" className={`vm-demo-voice${voiceOn ? " vm-demo-voice-on" : ""}`} aria-pressed={voiceOn} aria-label={voiceOn ? "Munshi's voice is on. Turn off" : "Munshi's voice is off. Turn on"} title={voiceOn ? "Voice on" : "Voice off"} onClick={() => setVoiceOn(!voiceOn)}>
            {voiceOn ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
          </button>
        </div>
        <div className="vm-demo-langs" role="radiogroup" aria-label="Language">
          {LANGUAGES.map((option) => (
            <button key={option.code} type="button" role="radio" aria-checked={language === option.code} disabled={recorder.recording || transcribing} onClick={() => setLanguage(option.code)} lang={option.code === "en" || option.code === "hi-Latn" ? undefined : option.code}>
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <p className="vm-demo-note">Sample shop data · Your real accounts stay private · <span className="vm-demo-count">{state.used}/{DEMO_LIMIT}</span></p>

      <div className="vm-demo-messages" ref={messages} role="log" aria-label="Demo conversation" aria-live="polite" aria-relevant="additions text" aria-busy={sending}>
        <div className="vm-demo-message vm-demo-assistant">
          <div className="vm-demo-message-label"><span>Munshi</span>{speakerButton({ requestId: `greeting-${language}`, content: copy.greeting })}</div>
          <p lang={language === "hi-Latn" ? "en" : language} dir="auto">{copy.greeting}</p>
        </div>
        {state.messages.map((message) => (
          <div key={`${message.requestId}-${message.role}`} className={`vm-demo-message vm-demo-${message.role}`}>
            {message.role === "assistant" ? <div className="vm-demo-message-label"><span>Munshi</span>{speakerButton(message)}</div> : null}
            <p lang={scriptLanguage(message.content) ?? "en"} dir="auto">{message.content}</p>
          </div>
        ))}
        {sending && (
          <>
            <div className="vm-demo-message vm-demo-user"><p>{pendingQuestion}</p></div>
            <div className="vm-demo-waiting" role="status"><span className="vm-demo-dots" aria-hidden="true"><i /><i /><i /></span>{copy.thinking}</div>
          </>
        )}
      </div>

      {state.used === 0 && !sending && <div className="vm-demo-summary" aria-label="Sample shop overview"><div><span>Sample sales today</span><strong>₹24,850</strong></div><div><span>Sample GST bills</span><strong>18 bills</strong></div></div>}
      {!atLimit && !sending && suggestions.length > 0 && <div className={`vm-demo-suggestions${state.used > 0 ? " vm-demo-suggestions-row" : ""}`} aria-label="Try a question">{suggestions.map((question) => <button key={question} type="button" disabled={busy || recorder.recording} onClick={() => { void send(question); }}>{question}</button>)}</div>}
      {speakingId && waitingForTap ? <button type="button" className="vm-demo-tap" onClick={() => undefined}><Volume2 size={15} aria-hidden="true" />{copy.tapToHear}</button> : null}
      {voiceError && !speakingId ? <p className="vm-demo-voice-note" role="status">{voiceError === "limit" ? "Munshi's voice is resting for now; the reply is above." : "Munshi's voice couldn't play just now. Tap the speaker to try again."}</p> : null}
      {error && (
        <div className="vm-demo-error" role="alert">
          <p>{error}</p>
          {failedQuestion && !atLimit ? <button type="button" disabled={busy} onClick={() => { void send(failedQuestion); }}><RotateCcw size={15} aria-hidden="true" />Try again</button> : null}
        </div>
      )}

      {atLimit ? <div className="vm-demo-trial" role="status"><strong>You’ve tried your 10 free chats.</strong><p>Bring Munshi to your own dukaan. Start your free trial to keep chatting with your business data.</p><Link to="/register" className="vm-button">Start Free Trial</Link></div> : <>
        <form className="vm-demo-composer" onSubmit={submit}>
          <label className="sr-only" htmlFor="vm-demo-question">Ask Munshi about the sample shop</label>
          <textarea ref={input} id="vm-demo-question" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={recorder.recording ? copy.listening : copy.placeholder} rows={1} maxLength={500} disabled={restoring || transcribing || recorder.recording} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(draft); } }} />
          {draft.trim() ? (
            <button className="vm-demo-send" type="submit" disabled={busy || recorder.recording} aria-label="Send message"><Send size={18} aria-hidden="true" /></button>
          ) : (
            <button className={`vm-demo-mic${recorder.recording ? " vm-demo-recording" : ""}`} type="button" onClick={() => { void toggleMic(); }} disabled={busy || !voiceRecordingSupported} aria-label={recorder.recording ? "Stop recording and send" : "Speak to Munshi"} aria-pressed={recorder.recording} title={voiceRecordingSupported ? "Tap to start or stop recording" : "Voice input isn’t supported here. Type your question instead."}>{startingMic || transcribing ? <LoaderCircle size={20} className="vm-demo-spinner" aria-hidden="true" /> : recorder.recording ? <Square size={18} fill="currentColor" aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}</button>
          )}
        </form>
        <p className="vm-demo-controls" role="status">{status}</p>
      </>}
    </section>
  );
}
