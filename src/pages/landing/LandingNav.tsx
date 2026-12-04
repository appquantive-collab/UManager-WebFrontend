import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";

const links = [["Features", "#features"], ["Tutorials", "#tutorials"], ["Pricing", "#pricing"], ["FAQ", "#faq"], ["Contact", "#contact"]] as const;

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location]);

  return (
    <header className="vm-header">
      <div className="vm-container vm-nav">
        <a href="#top" className="vm-brand" aria-label="VoiceMunshi home" onClick={() => setOpen(false)}>
          <img src="/logo-192.png" alt="" width="44" height="44" />
          <span>Voice<span>Munshi</span></span>
        </a>
        <nav aria-label="Primary navigation" className="vm-desktop-nav">
          {links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <div className="vm-nav-actions">
          <Link to="/login" className="vm-sign-in">Sign In</Link>
          <Link to="/register" className="vm-button vm-nav-trial">Start Free Trial</Link>
          <button className="vm-menu-button" type="button" aria-expanded={open} aria-controls="vm-mobile-nav" aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
      </div>
      {open && (
        <nav id="vm-mobile-nav" className="vm-mobile-nav vm-container" aria-label="Mobile navigation" onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
          {links.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
          <Link to="/login" onClick={() => setOpen(false)}>Sign In</Link>
          <Link to="/register" className="vm-button" onClick={() => setOpen(false)}>Start Free Trial</Link>
        </nav>
      )}
    </header>
  );
}
