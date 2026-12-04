import { useEffect } from "react";
import { LandingNav } from "./LandingNav";
import { LandingHero } from "./LandingHero";
import { LandingFeatures } from "./LandingFeatures";
import { LandingPricing } from "./LandingPricing";
import { LandingTutorials } from "./LandingTutorials";
import { LandingContact } from "./LandingContact";
import { LandingFooter } from "./LandingFooter";
import { LandingFaq } from "./LandingFaq";
import "./landing-layout.css";

/** Public voicemunshi.com website. App onboarding lives at /welcome. */
export function LandingPage() {
  useEffect(() => {
    const previousLanguage = document.documentElement.lang;
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const previousViewport = viewport?.content;
    document.documentElement.lang = "en";
    document.documentElement.classList.add("vm-website");
    if (viewport) viewport.content = "width=device-width, initial-scale=1.0, viewport-fit=cover";
    return () => {
      document.documentElement.lang = previousLanguage;
      document.documentElement.classList.remove("vm-website");
      if (viewport && previousViewport) viewport.content = previousViewport;
    };
  }, []);

  return (
    <div className="vm-landing">
      <a href="#top" className="vm-skip-link">Skip to content</a>
      <LandingNav />
      <main id="top">
        <LandingHero />
        <div className="jaali-divider h-6" aria-hidden="true" />
        <LandingFeatures />
        <LandingTutorials />
        <LandingPricing />
        <LandingFaq />
        <LandingContact />
      </main>
      <LandingFooter />
    </div>
  );
}
