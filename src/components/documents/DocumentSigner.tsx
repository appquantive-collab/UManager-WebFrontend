import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/Button";
import { ListOrdered, Lock } from "lucide-react";
import { InfoCard, InfoPoints, SettingsColumns } from "../settings/SettingsLayout";
import { SignaturePad } from "./SignaturePad";
import { apiUpload } from "../../lib/api";
import { withVoiceMunshiLink } from "../../lib/marketing";
import { showError } from "../../lib/toast";

type Placement = { page: number; x: number; y: number; width: number; height: number };
const initial = (page: number, width: number, height: number): Placement => ({ page, x: .62, y: .8, width: .3, height: Math.min(.18, .3 * width / 3 / height) });

export function DocumentSigner() {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState({ width: 600, height: 800 });
  const [signature, setSignature] = useState<string | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [busy, setBusy] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [signed, setSigned] = useState<{ url: string; file: File } | null>(null);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const current = placements.find(p => p.page === page);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => () => { if (signed) URL.revokeObjectURL(signed.url); }, [signed]);
  useEffect(() => () => { void pdf?.loadingTask.destroy(); }, [pdf]);
  useEffect(() => {
    if (!pdf || !canvas.current) return;
    let active = true;
    let task: ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]> | undefined;
    setPreviewReady(false);
    void pdf.getPage(page + 1).then(async source => {
      if (!active || !canvas.current) return;
      const viewport = source.getViewport({ scale: 1 });
      const scaled = source.getViewport({ scale: Math.min(1.5, 900 / viewport.width) });
      if (scaled.width * scaled.height > 6_000_000) throw new Error("PDF page is too large");
      const target = canvas.current;
      target.width = scaled.width; target.height = scaled.height;
      setSize({ width: viewport.width, height: viewport.height });
      task = source.render({ canvas: target, viewport: scaled });
      await task.promise;
      if (active) setPreviewReady(true);
    }).catch(() => { if (active) setError(t("signing.failed")); });
    return () => { active = false; task?.cancel(); };
  }, [pdf, page, t]);

  const choose = async (next: File | undefined) => {
    if (!next) return;
    const token = ++generation.current;
    setError(""); setSigned(null); setPreviewReady(false); setBusy(true);
    try {
      if (next.size > 10 * 1024 * 1024) throw new Error(t("signing.fileLimit"));
      if (!["application/pdf", "image/png", "image/jpeg"].includes(next.type)) throw new Error(t("signing.formats"));
      if (next.type === "application/pdf") {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
        const doc = await pdfjs.getDocument({ data: new Uint8Array(await next.arrayBuffer()), useSystemFonts: true }).promise;
        if (doc.numPages > 100) { await doc.loadingTask.destroy(); throw new Error(t("signing.fileLimit")); }
        const first = await doc.getPage(1), viewport = first.getViewport({ scale: 1 });
        if (generation.current !== token) { await doc.loadingTask.destroy(); return; }
        setPhoto(null); setPdf(doc); setSize({ width: viewport.width, height: viewport.height });
        setPlacements([initial(0, viewport.width, viewport.height)]);
      } else {
        const url = URL.createObjectURL(next), image = new Image();
        image.src = url;
        try { await image.decode(); } catch { URL.revokeObjectURL(url); throw new Error(t("signing.failed")); }
        if (generation.current !== token) { URL.revokeObjectURL(url); return; }
        if (image.naturalWidth * image.naturalHeight > 40_000_000) { URL.revokeObjectURL(url); throw new Error(t("signing.fileLimit")); }
        setPdf(null); setPhoto(url); setSize({ width: image.naturalWidth, height: image.naturalHeight });
        setPlacements([initial(0, image.naturalWidth, image.naturalHeight)]); setPreviewReady(true);
      }
      setPage(0); setFile(next);
    } catch (e) { setError(e instanceof Error ? e.message : t("signing.failed")); }
    finally { if (generation.current === token) setBusy(false); }
  };
  const update = (value: Placement) => { setSigned(null); setPlacements(rows => [...rows.filter(p => p.page !== page), value]); };
  const exportPdf = async () => {
    if (!file || !signature) return;
    setBusy(true); setError("");
    try {
      const form = new FormData(); form.append("document", file); form.append("signature", signature); form.append("placements", JSON.stringify(placements));
      const blob = await apiUpload<Blob>("/documents/sign", form, "blob");
      const result = new File([blob], file.name.replace(/\.[^.]+$/, "") + "-signed.pdf", { type: "application/pdf" });
      setSigned({ url: URL.createObjectURL(result), file: result });
    } catch { setError(t("signing.failed")); } finally { setBusy(false); }
  };
  return <SettingsColumns main={<section className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
    <div><h3 className="text-lg font-bold">{t("signing.documents")}</h3><p className="mt-1 text-sm text-text-muted">{t("signing.formats")}</p></div>
    <label className="block text-sm font-semibold">{t("signing.choose")}<input type="file" accept="application/pdf,image/png,image/jpeg" disabled={busy} className="mt-2 block w-full rounded-xl border border-border p-3 text-sm" onChange={event => void choose(event.target.files?.[0])} /></label>
    <SignaturePad onChange={value => { setSignature(value); setSigned(null); }} />
    {file ? <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="truncate text-sm font-semibold">{file.name}</p>{pdf ? <div className="flex items-center gap-2"><Button variant="ghost" disabled={!page || busy} onClick={() => setPage(page - 1)}>{t("signing.previous")}</Button><span className="text-sm">{t("signing.page", { page: page + 1, total: pdf.numPages })}</span><Button variant="ghost" disabled={page >= pdf.numPages - 1 || busy} onClick={() => setPage(page + 1)}>{t("signing.next")}</Button></div> : null}</div>
      <p className="text-sm text-text-muted">{t("signing.placeHint")}</p>
      <div role="button" tabIndex={0} aria-label={t("signing.place")} className="relative w-full overflow-hidden border border-border bg-white" style={{ aspectRatio: `${size.width}/${size.height}` }}
        onClick={event => {
          if (!signature || !previewReady || busy || (!current && placements.length >= 20)) return;
          const rect = event.currentTarget.getBoundingClientRect(); const seed = current ?? initial(page, size.width, size.height);
          update({ ...seed, x: Math.max(0, Math.min(1 - seed.width, (event.clientX - rect.left) / rect.width - seed.width / 2)), y: Math.max(0, Math.min(1 - seed.height, (event.clientY - rect.top) / rect.height - seed.height / 2)) });
        }}
        onKeyDown={event => {
          if (!signature || !previewReady || busy) return;
          if (event.key === "Enter" && !current && placements.length < 20) { event.preventDefault(); update(initial(page, size.width, size.height)); }
          if (current && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
            event.preventDefault(); update({ ...current, x: Math.max(0, Math.min(1 - current.width, current.x + (event.key === "ArrowRight" ? .01 : event.key === "ArrowLeft" ? -.01 : 0))), y: Math.max(0, Math.min(1 - current.height, current.y + (event.key === "ArrowDown" ? .01 : event.key === "ArrowUp" ? -.01 : 0))) });
          }
        }}>
        {pdf ? <canvas ref={canvas} className="block w-full" /> : photo ? <img src={photo} alt={t("signing.preview")} className="block w-full" /> : null}
        {signature && current && previewReady ? <img src={signature} alt={t("signing.draw")} className="pointer-events-none absolute border border-dashed border-primary object-fill" style={{ left: `${current.x * 100}%`, top: `${current.y * 100}%`, width: `${current.width * 100}%`, height: `${current.height * 100}%` }} /> : null}
      </div>
      {current ? <label className="flex items-center gap-3 text-sm">{t("signing.size")}<input type="range" min="10" max="60" value={current.width * 100} onChange={e => { const width = Number(e.target.value) / 100, height = Math.min(.9, width * size.width / 3 / size.height); update({ ...current, width, height, x: Math.min(current.x, 1 - width), y: Math.min(current.y, 1 - height) }); }} /></label> : null}
      <div className="flex flex-wrap items-center gap-3"><p className="text-sm">{t("signing.placed", { count: placements.length })}</p>{current ? <Button variant="ghost" disabled={busy} onClick={() => { setSigned(null); setPlacements(rows => rows.filter(p => p.page !== page)); }}>{t("signing.removePage")}</Button> : null}</div>
    </div> : null}
    {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    <div className="flex flex-wrap gap-3"><Button disabled={!file || !signature || !placements.length || !previewReady || busy} isLoading={busy} onClick={() => void exportPdf()}>{t("signing.createPdf")}</Button>
      {signed ? <><a href={signed.url} download={signed.file.name} className="inline-flex min-h-11 items-center rounded-xl border border-primary px-4 text-sm font-bold text-primary">{t("signing.download")}</a>{navigator.canShare?.({ files: [signed.file] }) ? <Button variant="secondary" onClick={() => void navigator.share({ files: [signed.file], title: signed.file.name, text: withVoiceMunshiLink(signed.file.name) }).catch(error => { if (error.name !== "AbortError") showError(t("signing.failed")); })}>{t("signing.share")}</Button> : null}</> : null}
    </div>
  </section>} side={<>
    <InfoCard icon={ListOrdered} title={t("settingsSide.documents.stepsTitle")}>
      <ol className="space-y-2.5">
        {[1, 2, 3, 4].map(n => <li key={n} className="flex items-start gap-2.5 text-sm leading-relaxed text-text">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-container text-xs font-bold text-primary">{n}</span>
          <span className="min-w-0">{t(`settingsSide.documents.step${n}`)}</span>
        </li>)}
      </ol>
    </InfoCard>
    <InfoCard icon={Lock} title={t("settingsSide.documents.privateTitle")}>
      <InfoPoints items={[t("signing.privacy"), t("signing.fileLimit")]} />
    </InfoCard>
  </>} />;
}
