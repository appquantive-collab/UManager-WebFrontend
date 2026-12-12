import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";
import { SignPlate } from "./bazaar";

const tutorials = [
  { id: "voice", duration: "0:08", topic: "Voice Billing", hindi: "बोलकर अपना हिसाब संभालें", title: "Manage your business with your voice", description: "See how to speak naturally to Munshi in Hindi and get help with your shop’s daily work." },
  { id: "billing", duration: "0:07", topic: "Bills & Inventory", hindi: "बिल बनाएं, स्टॉक संभालें", title: "Create bills and manage stock", description: "A quick walkthrough of billing, product entries, and keeping your business records together." },
  { id: "ai", duration: "0:15", topic: "Munshi AI", hindi: "अपने मुंशी से कुछ भी पूछें", title: "Meet your AI business assistant", description: "Discover how Munshi helps you understand your sales, customer balances, and business." },
] as const;

export function LandingTutorials() {
  const [active, setActive] = useState<(typeof tutorials)[number] | null>(null);
  const [slide, setSlide] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const modal = dialog.current;
    const previousOverflow = document.body.style.overflow;
    modal?.showModal();
    document.body.style.overflow = "hidden";
    return () => { modal?.close(); document.body.style.overflow = previousOverflow; };
  }, [active]);

  // On phones the cards are a swipe row: the dot under it follows the card in view.
  const onScroll = () => {
    const el = row.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    setSlide(Math.min(tutorials.length - 1, Math.round(el.scrollLeft / (first.offsetWidth + 16))));
  };

  return (
    <section id="tutorials" className="vm-bz-section vm-bz-ivory">
      <div className="vm-container">
        <div className="vm-bz-intro">
          <SignPlate short={<span lang="hi">हिंदी में सीखिए</span>}>
            <span lang="hi">हिंदी में सीखिए</span> · Video tutorials
          </SignPlate>
          <h2 className="vm-bz-title">Seekhiye apni bhasha mein.</h2>
        </div>
        <div className="vm-bz-three vm-bz-videos" ref={row} onScroll={onScroll}>
          {tutorials.map(tutorial => (
            <article className="vm-bz-card vm-bz-video" key={tutorial.id}>
              <button className="vm-bz-video-cover vm-bz-shutter" type="button" onClick={() => setActive(tutorial)} aria-label={`Play ${tutorial.topic} tutorial, ${tutorial.duration}`}>
                <img src={`/tutorial/${tutorial.id}.jpg`} alt="" loading="lazy" decoding="async" width="360" height="640" />
                <span className="vm-bz-play"><Play size={26} fill="currentColor" aria-hidden="true" /></span>
                <span className="vm-bz-duration" aria-hidden="true">{tutorial.duration}</span>
              </button>
              <div className="vm-bz-video-copy">
                <span>{tutorial.topic}</span>
                <h3 lang="hi">{tutorial.hindi}</h3>
                <p>{tutorial.description}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="vm-bz-dots" aria-hidden="true">
          {tutorials.map((tutorial, index) => <span key={tutorial.id} data-active={index === slide} />)}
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
