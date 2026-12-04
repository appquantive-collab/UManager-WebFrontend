import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AudioLines, LoaderCircle, Mic, Send, Square, Volume2 } from "lucide-react";
import { DEMO_LIMIT, DEMO_STORAGE_KEY, DemoApiError, getDemoState, readSavedDemo, saveDemo, sendDemoMessage, transcribeDemoVoice, type DemoMessage, type SavedDemo } from "../../lib/landing-demo-api";
import { useVoiceRecorder, voiceRecordingSupported } from "../../lib/speech";
import type { SupportedLanguageCode } from "../../lib/i18n";
import "./landing-demo.css";

const suggestions = ["आज कितनी बिक्री हुई?", "Which stock is running low?", "Who has unpaid dues?"];
const greeting = "नमस्ते! Try asking me about this sample shop’s sales, stock, or udhaar. You have 10 free messages.";

export function LandingDemo() {
  const [state, setState] = useState(readSavedDemo);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [restoring, setRestoring] = useState(true);
  const [transcribing, setTranscribing] = useState(false);
  const [startingMic, setStartingMic] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState<SupportedLanguageCode>("hi");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const messages = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const active = useRef(true);
  const sendingRef = useRef(false);
  const requestRef = useRef<{ question: string; requestId: string } | null>(null);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);
  const processingVoice = useRef(false);
  const atLimit = state.used >= DEMO_LIMIT;
  const recorder = useVoiceRecorder(reason => {
    setStartingMic(false);
    setError(reason === "denied" ? "Microphone access was denied. Allow it in your browser, or type your message below." : "Couldn’t start the microphone. You can still type your message.");
  });
  const busy = sending || restoring || transcribing || startingMic;

  const update = useCallback((next: SavedDemo) => { saveDemo(next); setState(next); }, []);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      if (speechRef.current) window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getDemoState(state.sessionId).then(result => { if (!cancelled) update({ ...result, sessionId: state.sessionId }); })
      .catch(() => { if (!cancelled) setError("Couldn’t refresh your demo. Please try sending your message again shortly."); })
      .finally(() => { if (!cancelled) setRestoring(false); });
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
    if (box) box.scrollTop = box.scrollHeight;
  }, [state.messages, sending, error]);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || sendingRef.current || atLimit || restoring) return;
    if (question.length > 500) { setError("Please keep your message to 500 characters."); return; }
    sendingRef.current = true;
    setSending(true);
    setPendingQuestion(question);
    setError("");
    if (speechRef.current) { window.speechSynthesis?.cancel(); setSpeakingId(null); }
    if (requestRef.current?.question !== question) requestRef.current = { question, requestId: crypto.randomUUID() };
    const requestId = requestRef.current.requestId;
    try {
      const lang: SupportedLanguageCode = /[\u0900-\u097f]/.test(question) ? "hi" : "en";
      const result = await sendDemoMessage({ sessionId: state.sessionId, requestId, question, lang });
      // Save the result even if the visitor navigated away while it was arriving.
      const next = { ...result, sessionId: state.sessionId };
      saveDemo(next);
      if (!active.current) return;
      setState(next);
      setDraft("");
      requestRef.current = null;
    } catch (cause) {
      if (!active.current) return;
      setDraft(question);
      if (cause instanceof DemoApiError && cause.code === "DEMO_LIMIT") {
        try { update({ ...await getDemoState(state.sessionId), sessionId: state.sessionId }); }
        catch { update({ ...state, used: DEMO_LIMIT, remaining: 0 }); }
      }
      setError(cause instanceof Error ? cause.message : "Couldn’t send your message. Please try again.");
    } finally {
      sendingRef.current = false;
      if (active.current) { setSending(false); setPendingQuestion(""); input.current?.focus({ preventScroll: true }); }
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
      const text = await transcribeDemoVoice(clip.blob, clip.durationMs, speechLanguage);
      if (!active.current) return;
      setDraft(text);
      await send(text);
    } catch (cause) {
      if (active.current) setError(cause instanceof Error ? cause.message : "Couldn’t transcribe your voice. Please type your message.");
    } finally { processingVoice.current = false; if (active.current) setTranscribing(false); }
  };

  const toggleMic = async () => {
    if (recorder.recording) { await stopRecording(); return; }
    if (busy || atLimit) return;
    setStartingMic(true);
    setError("");
    if (speechRef.current) { window.speechSynthesis?.cancel(); setSpeakingId(null); }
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
    if (!("speechSynthesis" in window)) { setError("Your browser doesn’t support reading aloud. You can read the reply above."); return; }
    window.speechSynthesis.cancel();
    if (speakingId === message.requestId) { setSpeakingId(null); speechRef.current = null; return; }
    const speech = new SpeechSynthesisUtterance(message.content);
    speech.lang = /[\u0900-\u097f]/.test(message.content) ? "hi-IN" : "en-IN";
    const voice = window.speechSynthesis.getVoices().find(item => item.lang === speech.lang);
    if (voice) speech.voice = voice;
    const finish = () => { if (speechRef.current !== speech) return; if (active.current) setSpeakingId(null); speechRef.current = null; };
    speech.onend = finish;
    speech.onerror = finish;
    speechRef.current = speech;
    setSpeakingId(message.requestId);
    window.speechSynthesis.speak(speech);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void send(draft); };

  return (
    <section className="vm-demo" aria-label="Try Munshi live demo" id="try-munshi">
      <div className="vm-demo-header"><div className="vm-demo-brand"><img src="/logo-192.png" alt="" width="40" height="40" /><div><strong>VoiceMunshi</strong><span>Try it live · हिंदी + EN</span></div></div><span className="vm-demo-count" aria-label={`${state.used} of 10 demo messages used`}>{state.used} / 10 chats</span></div>
      <p className="vm-demo-note">Sample shop data · Your real accounts stay private</p>

      <div className="vm-demo-messages" ref={messages} role="log" aria-label="Demo conversation" aria-live="polite" aria-relevant="additions text" aria-busy={sending}>
        <div className="vm-demo-message vm-demo-assistant"><div className="vm-demo-message-label"><span>VoiceMunshi</span><button type="button" aria-label={speakingId === "greeting" ? "Stop reading welcome" : "Read welcome aloud"} onClick={() => replay({ requestId: "greeting", content: greeting })}><Volume2 size={17} aria-hidden="true" /></button></div><p>{greeting}</p></div>
        {state.messages.map(message => <div key={`${message.requestId}-${message.role}`} className={`vm-demo-message vm-demo-${message.role}`}><div className="vm-demo-message-label"><span>{message.role === "user" ? "You" : "VoiceMunshi"}</span>{message.role === "assistant" && <button type="button" aria-label={speakingId === message.requestId ? "Stop reading reply" : "Read reply aloud"} onClick={() => replay(message)}><Volume2 size={17} aria-hidden="true" /></button>}</div><p lang={/[\u0900-\u097f]/.test(message.content) ? "hi" : "en"}>{message.content}</p></div>)}
        {sending && <><div className="vm-demo-message vm-demo-user"><div className="vm-demo-message-label">You</div><p>{pendingQuestion}</p></div><div className="vm-demo-waiting" role="status"><AudioLines size={18} aria-hidden="true" />Munshi is thinking…</div></>}
      </div>

      {state.used === 0 && <div className="vm-demo-summary" aria-label="Sample shop overview"><div><span>Sample Sales Today</span><strong>₹24,850</strong></div><div><span>Sample GST Bills</span><strong>18 Bills</strong></div></div>}
      {!atLimit && state.used === 0 && <div className="vm-demo-suggestions" aria-label="Try a question">{suggestions.map(question => <button key={question} type="button" disabled={busy || recorder.recording} onClick={() => { void send(question); }}>{question}</button>)}</div>}
      {error && <p className="vm-demo-error" role="alert">{error}</p>}

      {atLimit ? <div className="vm-demo-trial" role="status"><strong>You’ve tried your 10 free chats.</strong><p>Bring Munshi to your own dukaan. Start your free trial to keep chatting with your business data.</p><Link to="/register" className="vm-button">Start Free Trial</Link></div> : <>
        <form className="vm-demo-composer" onSubmit={submit}>
          <label className="sr-only" htmlFor="vm-demo-question">Ask Munshi about the sample shop</label>
          <textarea ref={input} id="vm-demo-question" value={draft} onChange={event => setDraft(event.target.value)} placeholder="Ask anything in Hindi or English…" rows={1} maxLength={500} disabled={busy || recorder.recording} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(draft); } }} />
          {draft.trim() && <button className="vm-demo-send" type="submit" disabled={busy || recorder.recording} aria-label="Send demo message"><Send size={18} aria-hidden="true" /></button>}
          <button className={`vm-demo-mic${recorder.recording ? " vm-demo-recording" : ""}`} type="button" onClick={() => { void toggleMic(); }} disabled={busy || !voiceRecordingSupported} aria-label={recorder.recording ? "Stop recording and send" : "Speak to Munshi"} aria-pressed={recorder.recording} title={voiceRecordingSupported ? "Tap to start or stop recording" : "Voice input isn’t supported here. Type your question instead."}>{startingMic || transcribing ? <LoaderCircle size={20} className="vm-demo-spinner" aria-hidden="true" /> : recorder.recording ? <Square size={18} fill="currentColor" aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}</button>
        </form>
        <div className="vm-demo-controls"><span role="status">{restoring ? "Restoring your conversation…" : recorder.recording ? "Listening… tap stop when done" : transcribing ? "Turning your voice into text…" : `${state.remaining} free message${state.remaining === 1 ? "" : "s"} left`}</span><label>Mic language<select value={speechLanguage} disabled={busy || recorder.recording} onChange={event => setSpeechLanguage(event.target.value as SupportedLanguageCode)} aria-label="Voice input language"><option value="hi">हिंदी</option><option value="en">English</option><option value="hi-Latn">Hinglish</option></select></label></div>
      </>}
    </section>
  );
}
