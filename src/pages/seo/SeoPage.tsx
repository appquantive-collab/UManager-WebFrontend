import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, MessageSquareQuote, Mic, PlayCircle, Sparkles } from "lucide-react";
import { LandingNav } from "../landing/LandingNav";
import { LandingFooter } from "../landing/LandingFooter";
import { SEO_PAGES, type SeoPageContent, type SeoSection } from "../../lib/seo-pages";
import "../landing/landing-layout.css";
import "./seo-page.css";

const formatDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Same hero grid, type scale and actions as the home page hero. */
function Hero({ page }: { page: SeoPageContent }) {
  const example = page.heroExample;
  return (
    <section className="relative pt-14 pb-16 border-b border-vm-light-outline-variant paper-texture">
      <div className="vm-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 flex flex-col gap-6">
          <nav aria-label="Breadcrumb" className="vm-seo-breadcrumb"><Link to="/">VoiceMunshi</Link><span aria-hidden="true">/</span><span aria-current="page">{page.label}</span></nav>
          <div className="inline-flex items-center gap-2.5 self-start px-3.5 py-1.5 rounded-full bg-vm-light-surface border border-vm-light-outline-variant">
            <span className="font-vm-label text-vm-label-sm text-vm-light-on-surface-variant">{page.eyebrow}</span>
          </div>
          <div className="flex flex-col gap-3 bahi-margin pl-5">
            <h1 className="font-vm-display text-vm-display-lg-mobile lg:text-vm-display-lg text-vm-light-on-surface text-balance">{page.h1}</h1>
            <p lang="hi" className="font-vm-headline text-vm-hindi-headline font-vm-devanagari text-vm-light-primary">{page.hindiLine}</p>
          </div>
          <p className="font-vm-body text-vm-body-lg text-vm-light-on-surface-variant max-w-[65ch] text-pretty">{page.intro}</p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a href="/#try-munshi" className="inline-flex items-center justify-center gap-[8px] px-6 py-3.5 rounded-[8px] bg-vm-light-primary text-vm-light-on-primary hover:bg-vm-sindoor-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vm-light-primary focus-visible:ring-offset-2 transition-colors duration-150">
              <Mic className="w-5 h-5" aria-hidden="true" />
              <span className="font-vm-label text-vm-label-lg">Speak to Munshi Free</span>
            </a>
            <a href="/#tutorials" className="inline-flex items-center justify-center gap-[8px] px-6 py-3.5 rounded-[8px] border border-vm-light-outline-variant bg-vm-light-surface text-vm-light-on-surface hover:bg-vm-light-surface-container-low hover:border-vm-light-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vm-light-primary transition-colors duration-150">
              <PlayCircle className="w-5 h-5 text-vm-light-primary" aria-hidden="true" />
              <span className="font-vm-label text-vm-label-lg">Watch Tutorials</span>
            </a>
          </div>
          <p className="font-vm-body text-vm-body-sm text-vm-light-on-surface-variant">By the VoiceMunshi team · Updated <time dateTime={page.updated}>{formatDate(page.updated)}</time></p>
        </div>

        <div className="lg:col-span-5 flex justify-center">
          <div className="relative w-full max-w-md pt-10 px-6 pb-6 rounded-t-full rounded-b-xl bg-vm-light-surface-container-low border border-vm-light-outline-variant">
            <div className="vm-seo-voice-card">
              <div className="vm-seo-mic" aria-hidden="true"><Mic className="w-7 h-7" /></div>
              <p className="font-vm-label text-vm-label-sm text-vm-light-on-surface-variant">You say</p>
              <p className="vm-seo-quote"><MessageSquareQuote className="w-5 h-5 text-vm-light-primary shrink-0" aria-hidden="true" /><span lang={example.sayLang}>“{example.say.replace(/^“|”$/g, "")}”</span></p>
              <p className="font-vm-label text-vm-label-sm text-vm-light-on-surface-variant">Munshi prepares</p>
              <p className="vm-seo-result"><Sparkles className="w-5 h-5 text-vm-light-secondary shrink-0" aria-hidden="true" /><span>{example.result}</span></p>
              <span className="font-vm-label text-vm-label-sm px-2.5 py-1 rounded-full bg-vm-light-secondary-container text-vm-light-on-secondary-container self-start">{example.chip}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Section({ section, shaded }: { section: SeoSection; shaded: boolean }) {
  const [lead, ...rest] = section.paragraphs ?? [];
  const hasBody = Boolean(section.steps || section.bullets || section.table || rest.length);
  return (
    <section id={section.id} className={`vm-section${shaded ? " vm-paper-section paper-texture" : ""}`} aria-labelledby={`${section.id}-heading`}>
      <div className="vm-container">
        <div className={`vm-section-intro${lead && hasBody ? " vm-intro-row" : ""}`}>
          <div>
            {section.hindi && <p lang="hi" className="vm-eyebrow">{section.hindi}</p>}
            <h2 id={`${section.id}-heading`}>{section.heading}</h2>
            {lead && !hasBody && <p className="vm-seo-lead">{lead}</p>}
          </div>
          {lead && hasBody && <p>{lead}</p>}
        </div>
        {rest.map(text => <p key={text} className="vm-seo-lead">{text}</p>)}
        {section.steps && (
          <ol className="vm-seo-card-grid vm-seo-steps">{section.steps.map((step, index) => (
            <li key={step} className="vm-seo-card"><span className="vm-seo-step-number" aria-hidden="true">{index + 1}</span><p>{step}</p></li>
          ))}</ol>
        )}
        {section.bullets && (
          <ul className="vm-seo-card-grid">{section.bullets.map(item => (
            <li key={item} className="vm-seo-card vm-seo-bullet"><CheckCircle2 className="w-5 h-5 text-vm-light-primary" aria-hidden="true" /><p>{item}</p></li>
          ))}</ul>
        )}
        {section.table && (
          <div className="vm-seo-table-wrap">
            <table className="vm-seo-table">
              <thead><tr>{section.table.columns.map((column, index) => <th key={index} scope="col">{column}</th>)}</tr></thead>
              <tbody>{section.table.rows.map(row => (
                <tr key={row.join("|")}>{row.map((cell, index) => index === 0 ? <th key={index} scope="row">{cell}</th> : <td key={index}>{cell}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

/** A public keyword page (e.g. /voice-billing-app); pre-rendered at build time. */
export function SeoPage({ page }: { page: SeoPageContent }) {
  useEffect(() => {
    const previousLanguage = document.documentElement.lang;
    document.documentElement.lang = page.lang;
    document.documentElement.classList.add("vm-website");
    window.scrollTo(0, 0);
    return () => {
      document.documentElement.lang = previousLanguage;
      document.documentElement.classList.remove("vm-website");
    };
  }, [page]);

  const related = SEO_PAGES.filter(item => item.path !== page.path);
  return (
    <div className="vm-landing vm-seo-page">
      <a href="#top" className="vm-skip-link">Skip to content</a>
      <LandingNav />
      <main id="top">
        <Hero page={page} />
        <div className="jaali-divider h-6" aria-hidden="true" />
        {page.sections.map((section, index) => <Section key={section.id} section={section} shaded={index % 2 === 1} />)}

        <section id="faq" className="vm-section vm-faq-section">
          <div className="vm-container vm-faq-layout">
            <div className="vm-section-intro"><p className="vm-eyebrow">Your questions, answered.</p><h2>{page.label}: frequently asked questions</h2><p>Still unsure how VoiceMunshi fits your business? Talk to our team.</p><a className="vm-faq-contact" href="/#contact">Ask us about your business</a></div>
            <div className="vm-faq-list">{page.faqs.map(item => <details key={item.question}><summary>{item.question}<span aria-hidden="true">+</span></summary><p>{item.answer}</p></details>)}</div>
          </div>
        </section>

        <section className="vm-section vm-paper-section paper-texture" aria-labelledby="related-heading">
          <div className="vm-container">
            <div className="vm-section-intro vm-intro-row">
              <div><p className="vm-eyebrow">Explore VoiceMunshi · <span lang="hi">और जानिए</span></p><h2 id="related-heading">More ways to work with Munshi.</h2></div>
              <p>Voice billing, awaz se hisaab, voice commands and spoken business answers — all in one AI Munshi app.</p>
            </div>
            <ul className="vm-seo-related">{related.map(item => (
              <li key={item.path}><Link to={item.path} className="vm-seo-card vm-seo-related-card"><span className="vm-eyebrow">{item.eyebrow}</span><strong>{item.label}</strong><span className="vm-seo-related-text">{item.description}</span><span className="vm-seo-related-more">Read more <ArrowRight size={16} aria-hidden="true" /></span></Link></li>
            ))}</ul>
            <div className="vm-seo-cta">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-vm-light-primary text-vm-light-on-primary flex items-center justify-center shrink-0"><Mic className="w-5 h-5" aria-hidden="true" /></div>
                <div>
                  <p className="font-vm-title text-vm-title-md text-vm-light-on-tertiary-container">Aap boliye. Munshi sambhale.</p>
                  <p className="font-vm-body text-vm-body-sm text-vm-light-on-surface-variant">Ask the demo ten free questions about a sample shop — no sign-in needed.</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a href="/#try-munshi" className="vm-button">Try Munshi Free</a>
                <Link to="/register" className="vm-button vm-button-secondary">Start Free Trial</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
