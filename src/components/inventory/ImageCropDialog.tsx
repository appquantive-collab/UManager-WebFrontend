import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { RotateCw, Undo2 } from "lucide-react";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";

const MAX_SIDE = 1600;
const FRAME = 280;

type Aspect = "square" | "original";

/**
 * Opens on a freshly chosen photo: crop (square or the whole photo), zoom,
 * rotate and drag it into place, then hand back a light JPEG (≤1600px) to upload.
 */
export function ImageCropDialog({
  file,
  busy,
  onCancel,
  onDone,
}: {
  file: File | null;
  busy?: boolean;
  onCancel: () => void;
  onDone: (file: File) => void;
}) {
  const { t } = useTranslation();
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [aspect, setAspect] = useState<Aspect>("square");
  const [zoom, setZoom] = useState(1);
  const [turns, setTurns] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [failed, setFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    setImage(null);
    setFailed(false);
    setAspect("square");
    setZoom(1);
    setTurns(0);
    setOffset({ x: 0, y: 0 });
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => setImage(img);
    img.onerror = () => setFailed(true);
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const sideways = turns % 2 === 1;
  const rotW = image ? (sideways ? image.naturalHeight : image.naturalWidth) : 1;
  const rotH = image ? (sideways ? image.naturalWidth : image.naturalHeight) : 1;
  const frameW = FRAME;
  const frameH = aspect === "square" ? FRAME : Math.round(Math.min(FRAME * 1.15, Math.max(FRAME * 0.5, (FRAME * rotH) / rotW)));

  /** How far the photo may move before an edge shows (in frame pixels). */
  const limits = useCallback(
    (z: number) => {
      const scale = Math.max(frameW / rotW, frameH / rotH) * z;
      return { x: Math.max(0, (rotW * scale - frameW) / 2), y: Math.max(0, (rotH * scale - frameH) / 2) };
    },
    [frameW, frameH, rotW, rotH]
  );
  const clamp = useCallback(
    (o: { x: number; y: number }, z = zoom) => {
      const lim = limits(z);
      return { x: Math.max(-lim.x, Math.min(lim.x, o.x)), y: Math.max(-lim.y, Math.min(lim.y, o.y)) };
    },
    [limits, zoom]
  );

  const draw = useCallback(
    (canvas: HTMLCanvasElement, outW: number, outH: number) => {
      if (!image) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      canvas.width = outW;
      canvas.height = outH;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outW, outH);
      const k = outW / frameW;
      const scale = Math.max(outW / rotW, outH / rotH) * zoom;
      ctx.save();
      ctx.translate(outW / 2 + offset.x * k, outH / 2 + offset.y * k);
      ctx.rotate((turns * Math.PI) / 2);
      ctx.scale(scale, scale);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
      ctx.restore();
    },
    [image, frameW, rotW, rotH, zoom, offset, turns]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    draw(canvas, Math.round(frameW * ratio), Math.round(frameH * ratio));
  }, [draw, image, frameW, frameH]);

  // Keep the photo covering the frame after zoom / rotate / shape changes.
  useEffect(() => setOffset((o) => clamp(o)), [clamp]);

  const save = () => {
    if (!image || !file) return;
    const visibleW = rotW / zoom;
    const outW = Math.round(Math.min(MAX_SIDE, aspect === "square" ? Math.min(visibleW, rotH / zoom) : visibleW));
    const outH = Math.round((outW * frameH) / frameW);
    const canvas = document.createElement("canvas");
    draw(canvas, Math.max(200, outW), Math.max(200, outH));
    canvas.toBlob(
      (blob) => {
        if (!blob) return setFailed(true);
        const name = `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`;
        onDone(new File([blob], name, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.85
    );
  };

  return (
    <Dialog open={file !== null} onClose={busy ? () => undefined : onCancel} title={t("imageCrop.title")}>
      {failed ? (
        <p className="text-sm text-danger">{t("imageCrop.failed")}</p>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div
            className="relative touch-none overflow-hidden rounded-xl border border-border bg-surface-muted"
            style={{ width: frameW, height: frameH, cursor: drag.current ? "grabbing" : "grab" }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
            }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              const d = drag.current;
              setOffset(clamp({ x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }));
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            {image ? <canvas ref={canvasRef} className="h-full w-full" aria-label={t("imageCrop.preview")} /> : <div className="h-full w-full animate-pulse" />}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="border border-white/40" />
              ))}
            </div>
          </div>
          <p className="text-xs text-text-muted">{t("imageCrop.dragHint")}</p>

          <div className="flex w-full max-w-[300px] rounded-lg bg-surface-muted p-1" role="radiogroup" aria-label={t("imageCrop.shape")}>
            {(["square", "original"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={aspect === value}
                onClick={() => {
                  setAspect(value);
                  setOffset({ x: 0, y: 0 });
                }}
                className={clsx(
                  "min-h-9 flex-1 rounded-md text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                  aspect === value ? "bg-surface text-text shadow-elevation-1" : "text-text-muted"
                )}
              >
                {t(`imageCrop.${value}`)}
              </button>
            ))}
          </div>

          <label className="flex w-full max-w-[300px] items-center gap-3 text-xs font-semibold text-text-muted">
            {t("imageCrop.zoom")}
            <input
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[var(--color-primary)]"
            />
          </label>

          <div className="flex w-full max-w-[300px] gap-2">
            <Button size="sm" variant="secondary" className="flex-1" onClick={() => setTurns((n) => (n + 1) % 4)}>
              <RotateCw size={15} aria-hidden="true" /> {t("imageCrop.rotate")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="flex-1"
              onClick={() => {
                setZoom(1);
                setTurns(0);
                setOffset({ x: 0, y: 0 });
              }}
            >
              <Undo2 size={15} aria-hidden="true" /> {t("imageCrop.reset")}
            </Button>
          </div>
        </div>
      )}
      <div className="mt-5 flex justify-end gap-3">
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          {t("imageCrop.cancel")}
        </Button>
        <Button onClick={save} isLoading={busy} disabled={!image || failed}>
          {t("imageCrop.use")}
        </Button>
      </div>
    </Dialog>
  );
}
