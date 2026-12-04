import { useState, type FormEvent } from "react";
import { Mail, PhoneCall } from "lucide-react";

export function LandingContact() {
  const [emailLink, setEmailLink] = useState("");
  const [error, setError] = useState("");
  const prepareRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = String(form.get("phone") ?? "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(phone)) { setError("Enter a valid 10-digit Indian mobile number."); setEmailLink(""); return; }
    setError("");
    const body = `Namaste VoiceMunshi,\n\nI would like a demo for my business.\n\nBusiness: ${String(form.get("business")).trim()}\nMobile: +91 ${phone}\nPreferred language: ${form.get("language")}\n\nPlease contact me to arrange a walkthrough.`;
    setEmailLink(`mailto:namaste@voicemunshi.in?subject=${encodeURIComponent("VoiceMunshi demo request")}&body=${encodeURIComponent(body)}`);
  };
  return (
    <section id="contact" className="vm-section">
      <div className="vm-container vm-contact-grid">
        <div className="vm-contact-copy"><p className="vm-heritage" lang="hi">पुराना भरोसा। नई समझ।</p><h2>Speak with our merchant support team in Hindi or English.</h2><p>Need help moving your old khata or setting up billing? Tell us about your business and let’s find the right way to get started.</p>
          <div className="vm-contact-methods"><a href="tel:+919820041230"><PhoneCall size={20} aria-hidden="true" /><span><small>Helpline & WhatsApp</small><strong>+91 98200 41230</strong></span></a><a href="mailto:namaste@voicemunshi.in"><Mail size={20} aria-hidden="true" /><span><small>Merchant Desk</small><strong>namaste@voicemunshi.in</strong></span></a></div>
        </div>
        <div className="vm-contact-form bahi-margin"><h3>Request a Free 1-on-1 Demo</h3><p>Share your details to prepare a demo request. Send it using your email app.</p>
          <form onSubmit={prepareRequest} onChange={() => { setEmailLink(""); setError(""); }}>
            <label>Shop or Business Name<input required name="business" type="text" autoComplete="organization" maxLength={150} placeholder="e.g., Agarwal Wholesale Mart" /></label>
            <div className="vm-form-row"><label>Mobile Number<input required name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={18} aria-describedby={error ? "vm-phone-error" : undefined} aria-invalid={Boolean(error)} placeholder="+91 98XXX XXXXX" /></label><label>Preferred Language<select name="language" defaultValue="Hindi"><option value="Hindi">Hindi (हिंदी)</option><option>English</option><option>Hinglish</option><option>Gujarati / Marathi</option></select></label></div>
            {error && <p className="vm-form-error" id="vm-phone-error" role="alert">{error}</p>}
            <button type="submit" className="vm-button">Prepare Demo Request</button>
            {emailLink && <div className="vm-request-ready" role="status"><p>Your request is ready. Open your email app to send it to our team.</p><a href={emailLink} className="vm-button">Send by Email</a></div>}
          </form>
        </div>
      </div>
    </section>
  );
}
