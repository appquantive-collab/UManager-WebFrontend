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
import "./bazaar.css";

/** Public voicemunshi.com website. App onboarding lives at /welcome. */
export function LandingPage() {
  useEffect(() => {
    const previousLanguage = document.documentElement.lang;
    document.documentElement.lang = "en";
    document.documentElement.classList.add("vm-website");
    return () => {
      document.documentElement.lang = previousLanguage;
      document.documentElement.classList.remove("vm-website");
    };
  }, []);

  return (
    <div className="vm-landing">
      <a href="#top" className="vm-skip-link">Skip to content</a>
      <LandingNav />
      <main id="top">
        <LandingHero />
        <div className="vm-bz-jaali" aria-hidden="true" />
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
