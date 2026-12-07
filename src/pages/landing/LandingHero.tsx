import { Apple, ArrowRight, CirclePlay, Mic, Smartphone } from "lucide-react";
import { useRef } from "react";
import { LandingDemo, type LandingDemoHandle } from "./LandingDemo";
import { Awning } from "./bazaar";

function IndiaFlag() {
  return <svg className="vm-bz-hero-flag" viewBox="0 0 24 16" aria-hidden="true">
    <path fill="#f3973b" d="M0 0h24v5.33H0z" /><path fill="#fff" d="M0 5.33h24v5.34H0z" /><path fill="#21834b" d="M0 10.67h24V16H0z" />
    <circle cx="12" cy="8" r="2" fill="none" stroke="#243d77" strokeWidth=".5" />
    {Array.from({ length: 24 }, (_, index) => <path key={index} d="M12 6.2v1.8" stroke="#243d77" strokeWidth=".2" transform={`rotate(${index * 15} 12 8)`} />)}
  </svg>;
}

function AndroidPlayIcon() {
  return <svg width="17" height="19" viewBox="0 0 20 22" aria-hidden="true"><path fill="#43d18c" d="M1 1 12 7.3 8 11Z" /><path fill="#32b8ed" d="M1 1 8 11 1 21Z" /><path fill="#ffc653" d="m12 7.3 7 4-7 4L8 11Z" /><path fill="#f1646c" d="m1 21 7-10 4 4.3Z" /></svg>;
}

export function LandingHero() {
  const demo = useRef<LandingDemoHandle>(null);
  return (
    <section className="vm-bz-hero vm-bz-ivory vm-bz-ruled vm-bz-margin">
      <div className="vm-container vm-bz-hero-grid grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

        <div className="vm-bz-hero-intro lg:col-span-7 flex flex-col gap-6">
          <div className="vm-bz-hero-badge">
            <IndiaFlag />
            <span>Built for India. Built around your voice.</span>
          </div>

          <div className="vm-bz-hero-heading flex flex-col gap-4 border-l-[3px] border-[#d99a86] pl-6">
            <h1 className="text-balance">
              <span className="block">India’s Voice-First</span>
              <span className="vm-bz-hero-accent block">AI Munshi.</span>
            </h1>
            <p lang="hi" className="vm-bz-hindi">
              बिल से लेकर हिसाब तक — कारोबार चलाइए, अपनी आवाज़ से।
            </p>
          </div>

          <p className="vm-bz-hero-copy text-pretty">
            VoiceMunshi is your voice-first AI business assistant. Speak to create bills, manage stock and khata, record purchases and payments, and get business answers in Hindi, Hinglish or English. Aap boliye. Munshi sambhale.
          </p>

          <div className="vm-bz-actions flex flex-wrap items-center gap-4 pt-1">
            <a href="#try-munshi" className="vm-button" onClick={event => { if (demo.current) { event.preventDefault(); demo.current.start(); } }}><Mic size={18} aria-hidden="true" /><span className="vm-bz-cta-desktop">Speak to Munshi Free</span><span className="vm-bz-cta-mobile">Try Munshi</span><ArrowRight className="vm-bz-cta-arrow" size={17} aria-hidden="true" /></a>
            <a href="#tutorials" className="vm-button vm-button-secondary"><CirclePlay size={19} aria-hidden="true" /><span>Watch Tutorials</span></a>
          </div>

          <div className="vm-bz-app-strip">
            <div className="vm-bz-app-summary">
              <div className="vm-bz-app-icon">
                <Smartphone size={20} aria-hidden="true" />
              </div>
              <div>
                <p>Take your Munshi with you</p>
                <p>Your billing, stock &amp; khata, wherever you go.</p>
              </div>
            </div>
            <div className="vm-bz-app-platforms">
              <a href="/welcome"><AndroidPlayIcon /><span>Use on Android</span></a>
              <a href="/welcome"><Apple size={17} fill="currentColor" aria-hidden="true" /><span>Use on iPhone</span></a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="vm-bz-stall">
            <Awning />
            <LandingDemo startRef={demo} />
          </div>
        </div>
      </div>
    </section>
  );
}
