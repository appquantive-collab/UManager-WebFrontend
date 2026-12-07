import { LANDING_FAQS } from "../../lib/site-seo";
import { SignPlate } from "./bazaar";

export function LandingFaq() {
  return (
    <section id="faq" className="vm-bz-section vm-bz-ivory">
      <div className="vm-container vm-bz-faq">
        <div>
          <SignPlate><span lang="hi">पूछिए</span> · FAQ</SignPlate>
          <h2 className="vm-bz-title">Shopkeepers often ask.</h2>
        </div>
        <div className="vm-bz-faq-list">
          {LANDING_FAQS.map((item, index) => (
            <details key={item.question} open={index === 0}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
