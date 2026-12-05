import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";

const tutorials = [
  { id: "voice", topic: "Voice Billing", hindi: "बोलकर अपना हिसाब संभालें", title: "Manage your business with your voice", description: "See how to speak naturally to Munshi in Hindi and get help with your shop’s daily work." },
  { id: "billing", topic: "Bills & Inventory", hindi: "बिल बनाएं, स्टॉक संभालें", title: "Create bills and manage stock", description: "A quick walkthrough of billing, product entries, and keeping your business records together." },
  { id: "ai", topic: "Munshi AI", hindi: "अपने मुंशी से कुछ भी पूछें", title: "Meet your AI business assistant", description: "Discover how Munshi helps you understand your sales, customer balances, and business." },
] as const;

export function LandingTutorials() {
  const [active, setActive] = useState<(typeof tutorials)[number] | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!active) return;
    const modal = dialog.current;
    const previousOverflow = document.body.style.overflow;
    modal?.showModal();
    document.body.style.overflow = "hidden";
    return () => { modal?.close(); document.body.style.overflow = previousOverflow; };
  }, [active]);

  return (
    <section id="tutorials" className="vm-section">
      <div className="vm-container">
        <div className="vm-section-intro vm-intro-row">
          <div><p className="vm-eyebrow">Quick Video Guides · <span lang="hi">आसान वीडियो ट्यूटोरियल</span></p><h2>Learn to run your business by voice.</h2></div>
          <p>Short Hindi walkthroughs for billing, stock and khata. Speak a task, review the details and confirm it with Munshi.</p>
        </div>
        <div className="vm-tutorial-grid">
          {tutorials.map(tutorial => (
            <article className="vm-tutorial-card" key={tutorial.id}>
              <button className="vm-tutorial-cover" type="button" onClick={() => setActive(tutorial)} aria-label={`Play ${tutorial.topic} tutorial`}>
                <img src={`/tutorial/${tutorial.id}.jpg`} alt="" loading="lazy" width="480" height="270" />
                <span className="vm-play"><Play size={24} fill="currentColor" aria-hidden="true" /></span><span className="vm-video-label">Hindi video guide</span>
              </button>
              <div className="vm-tutorial-copy"><p className="vm-eyebrow">{tutorial.topic}</p><h3 lang="hi">{tutorial.hindi}</h3><p>{tutorial.description}</p></div>
            </article>
          ))}
        </div>
      </div>
      {active && (
        <dialog ref={dialog} className="vm-video-dialog" aria-labelledby="vm-video-title" onCancel={() => setActive(null)} onClose={() => setActive(null)} onClick={event => { if (event.target === event.currentTarget) setActive(null); }}>
          <div className="vm-video-heading"><h3 id="vm-video-title">{active.title}</h3><button type="button" onClick={() => setActive(null)} aria-label="Close video"><X size={24} /></button></div>
          <video key={active.id} controls autoPlay playsInline poster={`/tutorial/${active.id}.jpg`} src={`/tutorial/${active.id}.mp4`}>Your browser does not support video playback. <a href={`/tutorial/${active.id}.mp4`}>Open the video</a>.</video>
        </dialog>
      )}
    </section>
  );
}
