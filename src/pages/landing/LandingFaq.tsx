import { LANDING_FAQS } from "../../lib/site-seo";

export function LandingFaq() {
  return <section id="faq" className="vm-section vm-faq-section">
    <div className="vm-container vm-faq-layout">
      <div className="vm-section-intro"><p className="vm-eyebrow">Your billing questions, answered.</p><h2>GST billing, voice, stock and khata — made clear.</h2><p>See how VoiceMunshi helps Indian shops and wholesalers manage everyday business.</p><a className="vm-faq-contact" href="#contact">Ask us about your business</a></div>
      <div className="vm-faq-list">{LANDING_FAQS.map(item => <details key={item.question}><summary>{item.question}<span aria-hidden="true">+</span></summary><p>{item.answer}</p></details>)}</div>
    </div>
  </section>;
}
