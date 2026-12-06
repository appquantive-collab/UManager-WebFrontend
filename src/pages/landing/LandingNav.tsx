import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuthStore } from "../../lib/auth-store";

const links = [["Features", "#features"], ["Tutorials", "#tutorials"], ["Pricing", "#pricing"], ["FAQ", "#faq"], ["Contact", "#contact"]] as const;

export function LandingNav({ appControls, onAppMenuClick }: { appControls?: ReactNode; onAppMenuClick?: () => void } = {}) {
  const [open, setOpen] = useState(false);
  const token = useAuthStore(state => state.accessToken);
  const checked = useAuthStore(state => state.isHydrated);
  const signedIn = Boolean(token) && checked;
  const checking = Boolean(token) && !checked;
  const location = useLocation();
  useEffect(() => setOpen(false), [location]);
  // Section links point at the home page when shown on a keyword page.
  const base = location.pathname === "/" ? "" : "/";

  return (
    <header className="vm-header">
      <div className="vm-container vm-nav">
        <a href={onAppMenuClick || base ? "/" : "#top"} className="vm-brand" aria-label="VoiceMunshi home" onClick={() => setOpen(false)}>
          <img src="/logo-192.png" alt="" width="44" height="44" />
          <span>Voice<span>Munshi</span></span>
        </a>
        {!onAppMenuClick && <nav aria-label="Primary navigation" className="vm-desktop-nav">
          {links.map(([label, href]) => <a key={href} href={base + href}>{label}</a>)}
        </nav>}
        <div className="vm-nav-actions">
          {onAppMenuClick ? <>
            {appControls}
            <button className="vm-menu-button vm-app-menu-button" type="button" aria-label="Open features menu" onClick={onAppMenuClick}><Menu size={22} aria-hidden="true" /></button>
          </> : <>
          {checking ? <span className="vm-sign-in vm-dashboard-link" role="status">Checking session…</span> : <Link to={signedIn ? "/app" : "/login"} className={`vm-sign-in${signedIn ? " vm-dashboard-link" : ""}`}>{signedIn ? "Go to Dashboard" : "Sign In"}</Link>}
          {!token && <Link to="/register" className="vm-button vm-nav-trial">Start Free Trial</Link>}
          <button className="vm-menu-button" type="button" aria-expanded={open} aria-controls="vm-mobile-nav" aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
          </>}
        </div>
      </div>
      {open && (
        <nav id="vm-mobile-nav" className="vm-mobile-nav vm-container" aria-label="Mobile navigation" onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
          {links.map(([label, href]) => <a key={href} href={base + href} onClick={() => setOpen(false)}>{label}</a>)}
          {checking ? <span role="status">Checking session…</span> : <Link to={signedIn ? "/app" : "/login"} onClick={() => setOpen(false)}>{signedIn ? "Go to Dashboard" : "Sign In"}</Link>}
          {!token && <Link to="/register" className="vm-button" onClick={() => setOpen(false)}>Start Free Trial</Link>}
        </nav>
      )}
    </header>
  );
}
