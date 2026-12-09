import { useState, type FormEvent } from "react";
import { SignPlate } from "./bazaar";

const LANGUAGES = ["Hindi", "Hinglish", "English", "Gujarati", "Marathi"];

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
    setEmailLink(`mailto:namastey@voicemunshi.com?subject=${encodeURIComponent("VoiceMunshi demo request")}&body=${encodeURIComponent(body)}`);
  };
  return (
    <section id="contact" className="vm-bz-section vm-bz-beige">
      <div className="vm-container vm-bz-contact">
        <div>
          <SignPlate><span lang="hi">नमस्ते</span> · Merchant desk</SignPlate>
          <h2 className="vm-bz-title">Baat kijiye, hum set up karenge.</h2>
          <dl>
            <div><dt>Helpline &amp; WhatsApp</dt><dd><a href="tel:+918192999411">+91 81929 99411</a></dd></div>
            <div><dt>Merchant desk</dt><dd><a href="mailto:namastey@voicemunshi.com">namastey@voicemunshi.com</a></dd></div>
          </dl>
        </div>
        <div className="vm-bz-form">
          <h3>Request a demo</h3>
          <form onSubmit={prepareRequest} onChange={() => { setEmailLink(""); setError(""); }}>
            <label>Shop name<input required name="business" type="text" autoComplete="organization" maxLength={150} placeholder="e.g. Sharma Kirana Store" /></label>
            <label>Mobile number<input required name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={18} aria-describedby={error ? "vm-phone-error" : undefined} aria-invalid={Boolean(error)} placeholder="+91" /></label>
            {error && <p className="vm-form-error" id="vm-phone-error" role="alert">{error}</p>}
            <fieldset>
              <legend>Preferred language</legend>
              <div className="vm-bz-langs">
                {LANGUAGES.map((language, index) => (
                  <label key={language}><input type="radio" name="language" value={language} defaultChecked={index === 0} /><span>{language}</span></label>
                ))}
              </div>
            </fieldset>
            <button type="submit" className="vm-button !min-h-[52px] !text-[17px]">Request Demo</button>
            {emailLink && <div className="vm-request-ready" role="status"><p>Your request is ready. Open your email app to send it to our team.</p><a href={emailLink} className="vm-button">Send by Email</a></div>}
          </form>
        </div>
      </div>
    </section>
  );
}
