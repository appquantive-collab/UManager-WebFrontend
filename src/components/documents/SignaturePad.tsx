import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/Button";

export function SignaturePad({ onChange }: { onChange: (image: string | null) => void }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);
  return <div className="space-y-2">
    <p className="text-sm text-text-muted">{t("signing.drawHint")}</p>
    <canvas ref={canvas} width={600} height={200} aria-label={t("signing.draw")} className="block aspect-[3/1] w-full touch-none rounded-xl border-2 border-dashed border-border bg-white"
      onPointerDown={event => {
        const c = canvas.current!, ctx = c.getContext("2d")!, rect = c.getBoundingClientRect();
        drawing.current = true; c.setPointerCapture(event.pointerId);
        const x = (event.clientX - rect.left) / rect.width * 600, y = (event.clientY - rect.top) / rect.height * 200;
        ctx.lineWidth = 2.5; ctx.strokeStyle = "#102a43"; ctx.fillStyle = "#102a43"; ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.beginPath(); ctx.arc(x, y, 1.25, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y);
        setHasInk(true);
      }}
      onPointerMove={event => {
        if (!drawing.current) return;
        const c = canvas.current!, ctx = c.getContext("2d")!, rect = c.getBoundingClientRect();
        ctx.lineTo((event.clientX - rect.left) / rect.width * 600, (event.clientY - rect.top) / rect.height * 200); ctx.stroke();
      }}
      onPointerUp={() => { if (drawing.current) { drawing.current = false; onChange(canvas.current!.toDataURL("image/png")); } }}
      onPointerCancel={() => { drawing.current = false; onChange(canvas.current!.toDataURL("image/png")); }}
    />
    <Button type="button" variant="ghost" disabled={!hasInk} onClick={() => { canvas.current!.getContext("2d")!.clearRect(0, 0, 600, 200); setHasInk(false); onChange(null); }}>{t("signing.clear")}</Button>
  </div>;
}
