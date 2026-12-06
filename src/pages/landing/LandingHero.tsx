import { Apple, Mic, Play, PlayCircle, Smartphone } from "lucide-react";
import { LandingDemo } from "./LandingDemo";

export function LandingHero() {
  return (
<section className="relative pt-14 pb-16 border-b border-vm-light-outline-variant paper-texture">
      <div className="vm-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="inline-flex items-center gap-2.5 self-start px-3.5 py-1.5 rounded-full bg-vm-light-surface border border-vm-light-outline-variant">
            <span className="font-vm-label text-vm-label-sm text-vm-light-on-surface-variant">Built for India. Built around your voice.</span>
          </div>

          <div className="flex flex-col gap-3 bahi-margin pl-5">
            <h1 className="font-vm-display text-vm-display-lg-mobile lg:text-vm-display-lg text-vm-light-on-surface text-balance">
              <span className="block">India’s Voice-First</span>
              <span className="block">AI Munshi.</span>
            </h1>
            <p lang="hi" className="font-vm-headline text-vm-hindi-headline font-vm-devanagari text-vm-light-primary">
              बिल से लेकर हिसाब तक — कारोबार चलाइए, अपनी आवाज़ से।
            </p>
          </div>

          <p className="font-vm-body text-vm-body-lg text-vm-light-on-surface-variant max-w-[65ch] text-pretty">
            VoiceMunshi is your voice-first AI business assistant. Speak to create bills, manage stock and khata, record purchases and payments, and get business answers in Hindi, Hinglish or English. Aap boliye. Munshi sambhale.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">

            <a href="#try-munshi" className="inline-flex items-center justify-center gap-[8px] px-6 py-3.5 rounded-[8px] bg-vm-light-primary text-vm-light-on-primary hover:bg-vm-sindoor-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vm-light-primary focus-visible:ring-offset-2 transition-colors duration-150">
              <Mic className="w-5 h-5" aria-hidden="true" />
              <span className="font-vm-label text-vm-label-lg">Speak to Munshi Free</span>
            </a>

            <a href="#tutorials" className="inline-flex items-center justify-center gap-[8px] px-6 py-3.5 rounded-[8px] border border-vm-light-outline-variant bg-vm-light-surface text-vm-light-on-surface hover:bg-vm-light-surface-container-low hover:border-vm-light-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vm-light-primary transition-colors duration-150">
              <PlayCircle className="w-5 h-5 text-vm-light-primary" aria-hidden="true" />
              <span className="font-vm-label text-vm-label-lg">Watch Tutorials</span>
            </a>
          </div>

          <div className="mt-2 p-4 rounded-[16px] bg-vm-light-tertiary-container border border-vm-haldi-gold flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-vm-light-primary text-vm-light-on-primary flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-vm-title text-vm-title-md text-vm-light-on-tertiary-container">Take your Munshi with you</p>
                <p className="font-vm-body text-vm-body-sm text-vm-light-on-surface-variant">Your billing, stock &amp; khata, wherever you go</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a href="/welcome" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-vm-ink-black text-vm-ivory hover:bg-vm-light-primary transition-colors duration-150">
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span className="font-vm-label text-vm-label-sm whitespace-nowrap">Use on Android</span>
              </a>
              <a href="/welcome" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-vm-ink-black text-vm-ivory hover:bg-vm-light-primary transition-colors duration-150">
                <Apple className="w-4 h-4" aria-hidden="true" />
                <span className="font-vm-label text-vm-label-sm whitespace-nowrap">Use on iPhone</span>
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex justify-center">
          <div className="relative w-full max-w-md sm:pt-8 sm:px-6 sm:pb-6 sm:rounded-t-full sm:rounded-b-xl sm:bg-vm-light-surface-container-low sm:border sm:border-vm-light-outline-variant">

            <svg className="hidden sm:block absolute top-6 left-1/2 -translate-x-1/2 w-56 h-20 opacity-20 pointer-events-none" viewBox="0 0 224 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M112 8L128 24L112 40L96 24L112 8Z" stroke="#A63F22" strokeWidth="1.2"></path>
              <path d="M80 24L96 40L80 56L64 40L80 24Z" stroke="#D6A34A" strokeWidth="1.2"></path>
              <path d="M144 24L160 40L144 56L128 40L144 24Z" stroke="#D6A34A" strokeWidth="1.2"></path>
              <circle cx="112" cy="24" r="2.5" fill="#A63F22"></circle>
            </svg>

            <LandingDemo />
          </div>
        </div>
      </div>
    </section>
  );
}
