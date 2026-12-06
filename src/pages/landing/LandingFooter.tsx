import { Link, useLocation } from "react-router-dom";
import { Apple, MonitorSmartphone, Smartphone } from "lucide-react";
import { useAuthStore } from "../../lib/auth-store";
import { SEO_PAGES } from "../../lib/seo-pages";

export function LandingFooter() {
  const token = useAuthStore(state => state.accessToken);
  const checked = useAuthStore(state => state.isHydrated);
  const signedIn = Boolean(token) && checked;
  const base = useLocation().pathname === "/" ? "" : "/";
  return (
    <footer className="vm-footer">
      <div className="vm-container vm-footer-grid">
        <div className="vm-footer-brand"><a href={`${base}#top`} className="vm-brand"><img src="/logo-192.png" alt="" width="48" height="48" /><span>Voice<span>Munshi</span></span></a><p className="vm-footer-tagline" lang="hi">पुराना भरोसा। नई समझ।</p><p>Empowering India’s kirana stores, wholesalers, and mandis with voice-first billing, digital bahi-khata, and AI business insights.</p></div>
        <div className="vm-footer-links"><h3>Product</h3><a href={`${base}#features`}>Voice Billing</a><a href={`${base}#bahi-khata`}>Digital Bahi-Khata</a><a href={`${base}#tutorials`}>Video Tutorials</a><a href={`${base}#pricing`}>Pricing Plans</a></div>
        <div className="vm-footer-links"><h3>Get in Touch</h3><a href={`${base}#contact`}>Contact Us</a><a href="mailto:namaste@voicemunshi.in">Merchant Support</a><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms of Service</Link>{(!token || checked) && <Link to={signedIn ? "/app" : "/login"}>{signedIn ? "Go to Dashboard" : "Sign in"}</Link>}{!token && <Link to="/register">Start Free Trial</Link>}</div>
        <div className="vm-footer-links" id="download"><h3>Your Shop. Wherever You Go.</h3><p>Use VoiceMunshi in your browser on your phone, tablet, or computer.</p><Link to="/welcome" className="vm-store-link"><Smartphone size={18} aria-hidden="true" />Use on Android</Link><Link to="/welcome" className="vm-store-link"><Apple size={18} aria-hidden="true" />Use on iPhone</Link></div>
      </div>
      <nav className="vm-container vm-footer-guides" aria-label="VoiceMunshi guides"><h3>Munshi AI Guides</h3><ul>{SEO_PAGES.map(page => <li key={page.path}><Link to={page.path}>{page.label}</Link></li>)}</ul></nav>
      <div className="vm-container vm-footer-bottom"><span>© {new Date().getFullYear()} VoiceMunshi. All rights reserved.</span><span><MonitorSmartphone size={16} aria-hidden="true" />Built for Indian business.</span></div>
    </footer>
  );
}
