import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import clsx from "clsx";
import { LEGAL_CONTACT, LEGAL_UPDATED, PRIVACY_POLICY, TERMS_OF_SERVICE, type LegalDocument } from "../../lib/legal-content";

const DOCS: Record<"privacy" | "terms", { path: string; doc: LegalDocument }> = {
  privacy: { path: "/privacy", doc: PRIVACY_POLICY },
  terms: { path: "/terms", doc: TERMS_OF_SERVICE },
};

/** Privacy Policy (/privacy) and Terms of Service (/terms): public, linked from sign-up, sign-in and the site footer. */
export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const { doc } = DOCS[kind];
  useEffect(() => {
    document.title = `${doc.title} · VoiceMunshi`;
    window.scrollTo(0, 0);
  }, [doc.title]);

  return (
    <div className="min-h-screen bg-background text-text">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-bold text-text">
            <img src="/logo-192.png" alt="" width="32" height="32" className="rounded-lg" />
            VoiceMunshi
          </Link>
          <nav className="flex gap-1 text-sm font-semibold" aria-label="Legal">
            {(Object.keys(DOCS) as (keyof typeof DOCS)[]).map((key) => (
              <Link
                key={key}
                to={DOCS[key].path}
                aria-current={key === kind ? "page" : undefined}
                className={clsx("rounded-lg px-3 py-1.5", key === kind ? "bg-primary text-on-primary" : "text-text-muted hover:bg-surface-muted")}
              >
                {DOCS[key].doc.title}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-3xl font-bold">{doc.title}</h1>
        <p className="mt-1 text-sm text-text-muted">Last updated: {LEGAL_UPDATED}</p>
        <p className="mt-4 leading-relaxed">{doc.intro}</p>

        <section className="mt-6 rounded-2xl border border-primary/30 bg-primary/5 p-4" aria-labelledby="legal-summary" lang="hi-Latn">
          <h2 id="legal-summary" className="flex items-center gap-2 text-base font-bold">
            <ShieldCheck size={18} className="text-primary" aria-hidden="true" />
            Saral bhasha mein
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
            {doc.summary.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        <nav className="mt-6 rounded-2xl border border-border bg-surface p-4 text-sm" aria-label="Contents">
          <ol className="grid gap-1 sm:grid-cols-2">
            {doc.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-primary hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {doc.sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-8 scroll-mt-4">
            <h2 className="text-xl font-bold">{s.title}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="mt-3 leading-relaxed">
                {p}
              </p>
            ))}
            {s.bullets ? (
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                {s.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        <footer className="mt-12 border-t border-border pt-6 text-sm text-text-muted">
          Questions about your data? Write to <a className="text-primary hover:underline" href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>. ·{" "}
          <Link to="/" className="text-primary hover:underline">
            VoiceMunshi home
          </Link>
        </footer>
      </main>
    </div>
  );
}
