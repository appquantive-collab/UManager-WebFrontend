import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, Mic, Package, Plus, Truck, Users, X } from "lucide-react";
import clsx from "clsx";
import { Dialog } from "../ui/Dialog";
import { TextField } from "../ui/TextField";
import { PhoneField } from "../ui/PhoneField";
import { Button } from "../ui/Button";
import { createProduct, listProducts, uploadProductImage } from "../../lib/products-api";
import { createCustomer, listCustomers } from "../../lib/customers-api";
import { createSupplier, listSuppliers } from "../../lib/suppliers-api";
import { showError, showSuccess } from "../../lib/toast";
import { errorMessage } from "../../lib/api-errors";

const STEPS = [
  { key: "products", icon: Package },
  { key: "customers", icon: Users },
  { key: "suppliers", icon: Truck },
] as const;
type StepKey = (typeof STEPS)[number]["key"];

const UNITS = ["pcs", "kg", "g", "litre", "ml", "metre", "box", "dozen", "packet", "bag"];

type Form = Record<string, string>;
const EMPTY: Record<StepKey, Form> = {
  products: { name: "", unit: "pcs", cost: "", price: "", stock: "", imageUrl: "" },
  customers: { name: "", phone: "" },
  suppliers: { name: "", phone: "", supplies: "" },
};

/** One saved entry, as shown in the "added so far" list. */
interface Row {
  id: string;
  name: string;
  detail: string;
  image?: string;
}

const amount = (value: string) => {
  const n = Number(value);
  return value.trim() && Number.isFinite(n) && n >= 0 ? n : undefined;
};

const inputClass = "h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

/** A new business's first three things: products, customers, suppliers. Each step can be skipped. */
export function StarterSetupModal({ open, onClose }: { open: boolean; onClose: (finished?: boolean) => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [stage, setStage] = useState(0);
  const [forms, setForms] = useState(EMPTY);
  /** Whether the entry form is open, per step (it closes after an add, and "Add another" reopens it). */
  const [formOpen, setFormOpen] = useState<Record<StepKey, boolean | null>>({ products: null, customers: null, suppliers: null });
  const [uploading, setUploading] = useState(false);
  const step = STEPS[stage].key;
  // A new step starts at the top, with the progress in view.
  const topRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "nearest" });
  }, [stage]);
  const form = forms[step];
  const setField = (field: string, value: string) => setForms((all) => ({ ...all, [step]: { ...all[step], [field]: value } }));

  const products = useQuery({ queryKey: ["products"], queryFn: () => listProducts(), enabled: open });
  const customers = useQuery({ queryKey: ["customers", "starter"], queryFn: () => listCustomers(), enabled: open });
  const suppliers = useQuery({ queryKey: ["suppliers", "starter"], queryFn: () => listSuppliers(), enabled: open });
  const rows: Record<StepKey, Row[]> = {
    products: (products.data ?? []).map((p) => ({
      id: p._id,
      name: p.name,
      image: p.imageUrl,
      detail: p.retailPrice ? t("starterSetup.perUnit", { price: p.retailPrice.toLocaleString("en-IN"), unit: p.unit }) : t("starterSetup.noPrice"),
    })),
    customers: (customers.data ?? []).map((c) => ({ id: c._id, name: c.name, detail: c.phone ?? "" })),
    suppliers: (suppliers.data ?? []).map((s) => ({ id: s._id, name: s.name, detail: [s.phone, s.supplies].filter(Boolean).join(" · ") })),
  };
  const list = rows[step];
  // The form starts open when nothing is added yet; after an add it folds into "Add another".
  const showForm = formOpen[step] ?? list.length === 0;

  const add = useMutation({
    mutationFn: async (target: StepKey) => {
      const f = forms[target];
      const name = f.name.trim();
      if (target === "products") {
        const price = amount(f.price) ?? 0;
        const stock = amount(f.stock);
        await createProduct({
          name,
          unit: f.unit || "pcs",
          purchasePrice: amount(f.cost) ?? 0,
          wholesalePrice: price,
          retailPrice: price,
          reorderLevel: 0,
          ...(f.imageUrl ? { imageUrl: f.imageUrl } : {}),
          ...(stock ? { openingStock: stock } : {}),
        });
      } else if (target === "customers") {
        await createCustomer({ name, ...(f.phone.trim() ? { phone: f.phone.trim() } : {}) });
      } else {
        await createSupplier({ name, ...(f.phone.trim() ? { phone: f.phone.trim() } : {}), ...(f.supplies.trim() ? { supplies: f.supplies.trim() } : {}) });
      }
      return { target, name };
    },
    onSuccess: ({ target, name }) => {
      setForms((all) => ({ ...all, [target]: { ...EMPTY[target], ...(target === "products" ? { unit: all.products.unit } : {}) } }));
      setFormOpen((all) => ({ ...all, [target]: false }));
      showSuccess(t("starterSetup.added", { name }));
      for (const key of [target, "stock-levels", "dashboard-summary"]) void queryClient.invalidateQueries({ queryKey: [key] });
    },
    onError: (err) => showError(errorMessage(err, t) || t("starterSetup.failed")),
  });

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadProductImage(file);
      setForms((all) => ({ ...all, products: { ...all.products, imageUrl: url } }));
    } catch {
      showError(t("starterSetup.photoFailed"));
    } finally {
      setUploading(false);
    }
  };

  const typed = form.name.trim().length > 0;
  const busy = add.isPending || uploading;
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (typed && !busy) add.mutate(step);
  };
  // Moving on with a name typed but not added: add it first, so nothing typed is lost.
  const next = async () => {
    if (typed && showForm) {
      try {
        await add.mutateAsync(step);
      } catch {
        return;
      }
    }
    if (stage === STEPS.length - 1) onClose(true);
    else setStage(stage + 1);
  };
  const skip = () => {
    setForms((all) => ({ ...all, [step]: EMPTY[step] }));
    if (stage === STEPS.length - 1) onClose(false);
    else setStage(stage + 1);
  };
  const last = stage === STEPS.length - 1;
  const StepIcon = STEPS[stage].icon;

  return (
    <Dialog
      open={open}
      onClose={() => onClose(false)}
      title={t("starterSetup.title")}
      footer={
        <div className="flex gap-2">
          {stage > 0 ? (
            <Button variant="secondary" onClick={() => setStage(stage - 1)} disabled={busy} aria-label={t("starterSetup.back")}>
              <ArrowLeft size={16} aria-hidden="true" />
            </Button>
          ) : null}
          <Button variant="ghost" onClick={skip} disabled={busy}>
            {t("starterSetup.skip")}
          </Button>
          <Button className="flex-1" onClick={() => void next()} isLoading={add.isPending} disabled={uploading}>
            {last ? t("starterSetup.finish") : t("starterSetup.next")}
            {last ? <Check size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
          </Button>
        </div>
      }
    >
      {/* Progress: three steps, each ticked once something is added. */}
      <ol ref={topRef} className="mb-4 flex scroll-mt-4 items-center" aria-label={t("starterSetup.stepOf", { n: stage + 1 })}>
        {STEPS.map(({ key, icon: Icon }, i) => {
          const done = rows[key].length > 0;
          const current = i === stage;
          return (
            <li key={key} className={clsx("flex items-center", i < STEPS.length - 1 && "flex-1")}>
              <button
                type="button"
                onClick={() => setStage(i)}
                aria-current={current ? "step" : undefined}
                className="flex flex-col items-center gap-1 rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <span
                  className={clsx(
                    "flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors",
                    done ? "border-success bg-success text-white" : current ? "border-primary bg-primary text-on-primary" : "border-border bg-surface text-text-muted"
                  )}
                >
                  {done ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}
                </span>
                <span className={clsx("text-xs font-semibold", current ? "text-primary" : "text-text-muted")}>{t(`starterSetup.steps.${key}`)}</span>
                <span className="text-[11px] text-text-muted">{done ? t("starterSetup.count", { count: rows[key].length }) : " "}</span>
              </button>
              {i < STEPS.length - 1 ? <span className={clsx("mx-1 mb-8 h-0.5 flex-1 rounded-full", done ? "bg-success" : "bg-border")} aria-hidden="true" /> : null}
            </li>
          );
        })}
      </ol>

      <div className="mb-4 flex items-start gap-3 rounded-2xl bg-primary/5 p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <StepIcon size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{t("starterSetup.stepOf", { n: stage + 1 })}</p>
          <p className="mt-0.5 text-sm leading-relaxed text-text">{t(`starterSetup.help.${step}`)}</p>
        </div>
      </div>

      {list.length ? (
        <ul className="mb-3 space-y-2" aria-label={t("starterSetup.sofar")}>
          {list.slice(0, 6).map((row) => (
            <li key={row.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2">
              {step === "products" ? (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-muted">
                  {row.image ? <img src={row.image} alt="" className="h-full w-full object-cover" /> : <Package size={18} className="text-text-muted" aria-hidden="true" />}
                </span>
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">{row.name.slice(0, 1).toUpperCase()}</span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-text">{row.name}</span>
                {row.detail ? <span className="block truncate text-xs text-text-muted">{row.detail}</span> : null}
              </span>
              <Check size={16} strokeWidth={3} className="shrink-0 text-success" aria-hidden="true" />
            </li>
          ))}
          {list.length > 6 ? <li className="px-1 text-xs text-text-muted">{t("starterSetup.more", { count: list.length - 6 })}</li> : null}
        </ul>
      ) : null}

      {showForm ? (
        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-primary/30 bg-surface p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-text">{t(`starterSetup.newEntry.${step}`)}</p>
            {list.length ? (
              <button type="button" onClick={() => setFormOpen((all) => ({ ...all, [step]: false }))} className="text-xs font-semibold text-text-muted hover:text-text">
                {t("starterSetup.cancel")}
              </button>
            ) : null}
          </div>

          {step === "products" ? (
            <div className="flex gap-3">
              <div className="relative shrink-0">
                <label
                  className={clsx(
                    "flex h-[88px] w-[88px] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed text-[11px] font-semibold transition-colors focus-within:ring-2 focus-within:ring-primary/40",
                    form.imageUrl ? "border-transparent" : "border-primary/40 bg-primary/5 text-primary hover:bg-primary/10",
                    uploading && "pointer-events-none"
                  )}
                >
                  {form.imageUrl ? (
                    <img src={form.imageUrl} alt={form.name} className="h-full w-full object-cover" />
                  ) : uploading ? (
                    <>
                      <Loader2 size={20} className="animate-spin" aria-hidden="true" />
                      {t("starterSetup.uploading")}
                    </>
                  ) : (
                    <>
                      <ImagePlus size={22} aria-hidden="true" />
                      {t("starterSetup.uploadPhoto")}
                    </>
                  )}
                  <input type="file" accept="image/*" className="sr-only" aria-label={t("starterSetup.uploadPhoto")} disabled={uploading} onChange={(e) => { void uploadPhoto(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                {form.imageUrl ? (
                  <button
                    type="button"
                    onClick={() => setField("imageUrl", "")}
                    aria-label={t("starterSetup.removePhoto")}
                    className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-text text-surface shadow"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                <TextField label={t("starterSetup.fields.productName")} value={form.name} onChange={(e) => setField("name", e.target.value)} autoFocus required />
              </div>
            </div>
          ) : (
            <TextField
              label={t(`starterSetup.fields.${step === "customers" ? "customerName" : "supplierName"}`)}
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              autoFocus
              required
            />
          )}

          {step === "products" ? (
            <>
              <div>
                <p className="mb-1.5 text-sm font-semibold text-text">{t("starterSetup.fields.unit")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {UNITS.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setField("unit", u)}
                      aria-pressed={form.unit === u}
                      className={clsx(
                        "h-8 rounded-full border px-3 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                        form.unit === u ? "border-primary bg-primary text-on-primary" : "border-border bg-surface text-text hover:bg-surface-muted"
                      )}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="block text-xs font-semibold text-text">
                  {t("starterSetup.fields.cost")}
                  <input value={form.cost} onChange={(e) => setField("cost", e.target.value)} inputMode="decimal" placeholder={`₹ / ${form.unit}`} className={clsx(inputClass, "mt-1")} />
                </label>
                <label className="block text-xs font-semibold text-text">
                  {t("starterSetup.fields.price")}
                  <input value={form.price} onChange={(e) => setField("price", e.target.value)} inputMode="decimal" placeholder={`₹ / ${form.unit}`} className={clsx(inputClass, "mt-1")} />
                </label>
                <label className="block text-xs font-semibold text-text">
                  {t("starterSetup.fields.stock")}
                  <input value={form.stock} onChange={(e) => setField("stock", e.target.value)} inputMode="decimal" placeholder={form.unit} className={clsx(inputClass, "mt-1")} />
                </label>
              </div>
            </>
          ) : (
            <>
              <PhoneField
                label={t("starterSetup.fields.phone")}
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                placeholder={t("starterSetup.optional")}
                onContact={(contact) => setForms((all) => ({ ...all, [step]: { ...all[step], phone: contact.phone, ...(all[step].name.trim() || !contact.name ? {} : { name: contact.name }) } }))}
              />
              {step === "suppliers" ? <TextField label={t("starterSetup.fields.supplies")} value={form.supplies} onChange={(e) => setField("supplies", e.target.value)} placeholder={t("starterSetup.optional")} /> : null}
            </>
          )}

          <Button type="submit" className="w-full" disabled={!typed || uploading} isLoading={add.isPending}>
            <Plus size={16} aria-hidden="true" />
            {t("starterSetup.add")}
          </Button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setFormOpen((all) => ({ ...all, [step]: true }))}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 py-3 text-sm font-bold text-primary outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <Plus size={18} aria-hidden="true" />
          {t(`starterSetup.addMore.${step}`)}
        </button>
      )}

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-surface-muted px-3 py-2.5 text-[13px] leading-relaxed text-text-muted">
        <Mic size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        {t("starterSetup.voiceTip")}
      </p>
    </Dialog>
  );
}
