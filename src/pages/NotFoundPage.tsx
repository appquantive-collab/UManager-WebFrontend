import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SEO_PAGES } from "../lib/seo-pages";

/**
 * Unknown URLs. Amplify's spa_fallback serves them with HTTP 200, so SiteMetadata
 * marks them noindex (getPageMeta returns indexable: false for unknown paths);
 * this page keeps the visitor on the site instead of showing a router error.
 */
export function NotFoundPage() {
  // Runs after SiteMetadata's effect (an earlier sibling of the router), so this title wins.
  useEffect(() => { document.title = "Page not found · VoiceMunshi"; }, []);
  return (
    <div className="min-h-screen bg-background text-text">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-bold text-text">
            <img src="/logo-192.png" alt="" width="32" height="32" className="rounded-lg" />
            VoiceMunshi
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-1 text-3xl font-bold">Ye page nahi mila</h1>
        <p className="mt-3 leading-relaxed text-text-muted">This page does not exist or has moved. Munshi ji can help you from the home page.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/" className="rounded-xl bg-primary px-4 py-2 font-semibold text-on-primary">VoiceMunshi home</Link>
          <Link to="/login" className="rounded-xl border border-border px-4 py-2 font-semibold">Sign in</Link>
        </div>
        <nav className="mt-10" aria-label="VoiceMunshi guides">
          <h2 className="text-lg font-bold">Munshi AI guides</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {SEO_PAGES.map(page => (
              <li key={page.path}><Link to={page.path} className="text-primary hover:underline">{page.label}</Link></li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}
