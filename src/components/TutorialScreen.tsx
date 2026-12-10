import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, Mic, Pause, Play, RotateCcw, Video } from "lucide-react";
import { useTranslation } from "react-i18next";
import { tutorialSlides } from "../lib/tutorial";
import { pickerLanguages } from "../lib/i18n";
import { useTutorialCopy } from "./tutorial-copy";
import "./tutorial.css";

interface TutorialScreenProps {
  onComplete: () => void;
  onSkip?: () => void;
  onSignIn?: () => void;
}

const LANGUAGE_ORDER = ["hi-Latn", "hi", "en", "pa", "gu", "ar"] as const;

export function TutorialScreen({ onComplete, onSkip = onComplete, onSignIn = onSkip }: TutorialScreenProps) {
  const { t, i18n } = useTranslation();
  const copy = useTutorialCopy();
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playRequestRef = useRef(0);
  const slide = tutorialSlides[index];
  const content = copy.slides[index];

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.classList.add("vm-intro-page");
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      document.documentElement.classList.remove("vm-intro-page");
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  // Stop sound when leaving a slide, closing the demo, or hiding the browser tab.
  useEffect(() => {
    const video = videoRef.current;
    const onVisibility = () => { if (document.hidden) video?.pause(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      playRequestRef.current += 1;
      video?.pause();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [index, attempt]);

  const goToSlide = (position: number) => {
    if (position === index) return;
    playRequestRef.current += 1;
    videoRef.current?.pause();
    setPlaying(false); setStarted(false); setFailed(false); setDuration(null);
    setIndex(position);
  };

  const togglePlay = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) { video.pause(); return; }
    const request = ++playRequestRef.current;
    if (video.ended) video.currentTime = 0;
    try {
      // Playback with sound begins only after the visitor presses Play.
      video.muted = false;
      await video.play();
    } catch {
      if (request === playRequestRef.current) { setPlaying(false); setFailed(true); }
    }
  };

  const next = () => {
    if (index === tutorialSlides.length - 1) onComplete();
    else goToSlide(index + 1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.preventDefault(); onSkip(); return; }
    if (event.key !== "Tab") return;
    const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], [tabindex="0"]');
    if (!controls?.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  const seconds = duration === null ? null : Math.round(duration);
  const durationLabel = seconds === null ? "" : ` · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div ref={dialogRef} className="vm-intro" role="dialog" aria-modal="true" aria-labelledby="tutorial-heading" tabIndex={-1} onKeyDown={handleKeyDown}>
      <div className={`vm-intro-shell${playing ? " vm-intro-shell--playing" : ""}`}>
        <div className="vm-intro-media" aria-hidden="true">
          <img src={`/tutorial/${slide}.jpg`} alt="" />
          <video key={`${slide}-${attempt}`} ref={videoRef} className={started ? "is-started" : ""}
            src={`/tutorial/${slide}.mp4`} poster={`/tutorial/${slide}.jpg`} playsInline preload="metadata" tabIndex={-1}
            onLoadedMetadata={(event) => { const value = event.currentTarget.duration; setDuration(Number.isFinite(value) ? value : null); }}
            onPlay={() => { setPlaying(true); setStarted(true); setFailed(false); }}
            onPause={() => setPlaying(false)}
            onEnded={() => { setPlaying(false); if (index < tutorialSlides.length - 1) goToSlide(index + 1); }}
            onError={() => { setFailed(true); setPlaying(false); }} />
        </div>
        <div className="vm-intro-scrim" aria-hidden="true" />
        <header className="vm-intro-header">
          <div className="vm-intro-brand">
            <span className="vm-intro-brand-mark"><Mic size={19} strokeWidth={2.2} aria-hidden="true" /></span>
            <span><strong>Voice<span>Munshi</span></strong><small>{copy.tagline}</small></span>
          </div>
          <button type="button" className="vm-intro-skip" onClick={onSkip}>{copy.skip}</button>
        </header>
        <div className="vm-intro-playback">
          {failed ? (
            <div className="vm-intro-error">
              <p role="status">{t("tutorial.videoError")}</p>
              <button type="button" className="vm-intro-retry" onClick={() => {
                setFailed(false); setPlaying(false); setStarted(false); setDuration(null); setAttempt((value) => value + 1);
              }}><RotateCcw size={16} aria-hidden="true" />{t("tutorial.retry")}</button>
            </div>
          ) : (
            <button type="button" className="vm-intro-play" aria-label={playing ? copy.pause : copy.play} onClick={() => { void togglePlay(); }}>
              {playing ? <Pause size={25} fill="currentColor" aria-hidden="true" /> : <Play size={25} fill="currentColor" aria-hidden="true" />}
            </button>
          )}
          <span className="vm-intro-badge"><Video size={13} aria-hidden="true" />Demo {index + 1}/{tutorialSlides.length}{durationLabel}</span>
        </div>
        <main className="vm-intro-content">
          {/* Language first: Hinglish is the default; the choice carries into sign-up and the app. */}
          <div className="vm-intro-langs" role="radiogroup" aria-label={t("language.label")}>
            {LANGUAGE_ORDER.map(code => pickerLanguages.find(l => l.code === code)).filter(l => l !== undefined).map(l => {
              const active = i18n.resolvedLanguage === l.code;
              return <button key={l.code} type="button" role="radio" aria-checked={active} className={active ? "is-active" : undefined} onClick={() => { void i18n.changeLanguage(l.code); }}>{l.label}</button>;
            })}
          </div>
          <section id="tutorial-panel" aria-live="polite" aria-atomic="true">
            <h1 id="tutorial-heading">{content.title}<span>{content.accent}</span></h1>
            <p>{content.description}</p>
          </section>
          <div className="vm-intro-navigation">
            <nav className="vm-intro-dots" aria-label={t("tutorial.slidesLabel")}>
              {tutorialSlides.map((id, position) => (
                <button key={id} type="button" onClick={() => goToSlide(position)}
                  aria-label={t("tutorial.goToSlide", { number: position + 1 })}
                  aria-current={position === index ? "step" : undefined} aria-controls="tutorial-panel"
                  onKeyDown={(event) => {
                    let target = position;
                    if (event.key === "ArrowRight") target = (position + 1) % tutorialSlides.length;
                    else if (event.key === "ArrowLeft") target = (position + tutorialSlides.length - 1) % tutorialSlides.length;
                    else if (event.key === "Home") target = 0;
                    else if (event.key === "End") target = tutorialSlides.length - 1;
                    else return;
                    event.preventDefault(); goToSlide(target);
                    event.currentTarget.parentElement?.querySelectorAll("button")[target]?.focus();
                  }}><span /></button>
              ))}
            </nav>
            <button type="button" className="vm-intro-next" onClick={next}>
              {index === tutorialSlides.length - 1 ? copy.finish : copy.next}<ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
          <footer className="vm-intro-footer"><span>{copy.account}</span><button type="button" onClick={onSignIn}>{copy.signIn}</button></footer>
        </main>
      </div>
    </div>
  );
}
