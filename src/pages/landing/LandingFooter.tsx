import { Link } from "react-router-dom";
import { Apple, MonitorSmartphone, Smartphone } from "lucide-react";
import { useAuthStore } from "../../lib/auth-store";

export function LandingFooter() {
  const token = useAuthStore(state => state.accessToken);
  const checked = useAuthStore(state => state.isHydrated);
  const signedIn = Boolean(token) && checked;
  return (
    <footer className="vm-footer">
      <div className="vm-container vm-footer-grid">
        <div className="vm-footer-brand"><a href="#top" className="vm-brand"><img src="/logo-192.png" alt="" width="48" height="48" /><span>Voice<span>Munshi</span></span></a><p className="vm-footer-tagline" lang="hi">पुराना भरोसा। नई समझ।</p><p>Empowering India’s kirana stores, wholesalers, and mandis with voice-first billing, digital bahi-khata, and AI business insights.</p></div>
        <div className="vm-footer-links"><h3>Product</h3><a href="#features">Voice Billing</a><a href="#bahi-khata">Digital Bahi-Khata</a><a href="#tutorials">Video Tutorials</a><a href="#pricing">Pricing Plans</a></div>
        <div className="vm-footer-links"><h3>Get in Touch</h3><a href="#contact">Contact Us</a><a href="mailto:namaste@voicemunshi.in">Merchant Support</a>{(!token || checked) && <Link to={signedIn ? "/app" : "/login"}>{signedIn ? "Go to Dashboard" : "Sign in"}</Link>}{!token && <Link to="/register">Start Free Trial</Link>}</div>
        <div className="vm-footer-links" id="download"><h3>Your Shop. Wherever You Go.</h3><p>Use VoiceMunshi in your browser on your phone, tablet, or computer.</p><Link to="/welcome" className="vm-store-link"><Smartphone size={18} aria-hidden="true" />Use on Android</Link><Link to="/welcome" className="vm-store-link"><Apple size={18} aria-hidden="true" />Use on iPhone</Link></div>
      </div>
      <div className="vm-container vm-footer-bottom"><span>© {new Date().getFullYear()} VoiceMunshi. All rights reserved.</span><span><MonitorSmartphone size={16} aria-hidden="true" />Built for Indian business.</span></div>
    </footer>
  );
}
