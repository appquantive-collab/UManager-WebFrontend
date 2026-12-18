import { ContactPickButton } from "../ui/ContactPickButton";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, FileText, ImagePlus, Loader2, MessageCircle, MessagesSquare, Pencil, Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { InvoiceDetailModal } from "../orders/InvoiceDetailModal";
import { OrderDetailModal } from "../orders/OrderDetailModal";
import { PurchaseDetailModal } from "../purchases/PurchaseDetailModal";
import { PartyPortfolioModal } from "../customers/PartyPortfolioModal";
import { AddCustomerModal, type EditableCustomer } from "../customers/AddCustomerModal";
import { getInvoice, type Invoice } from "../../lib/invoices-api";
import { getPurchase, type Purchase } from "../../lib/purchases-api";
import { getOrder, type Order } from "../../lib/orders-api";
import { getCustomerPortfolio } from "../../lib/customers-api";
import clsx from "clsx";
import { ApiError } from "../../lib/api";
import { formatCurrency } from "../../lib/format";
import { showError } from "../../lib/toast";
import { addSupplierPhone, confirmStep, customerMessageText, dismissStep, supplierRequestText, type AiChatMessage, type StepBill, type StepLine, type StepType, type WorkflowStep } from "../../lib/ai-chat-api";
import { sendChatMessage, startChat } from "../../lib/chat-api";
import { indianMobile, whatsappLink } from "../../lib/phone";
import { listProducts, uploadProductImage } from "../../lib/products-api";
import { getStockLevels } from "../../lib/stock-api";

/**
 * A Munshi AI workflow inside a chat reply: the steps it made from the
 * message ("add supplier → record purchase → bill Ravi → bill Kishan"). Only
 * the first waiting step is open: its details can be corrected, then done or
 * skipped, and the next one opens. Nothing is saved until the user confirms.
 */

const FORCE_CODES = new Set(["INSUFFICIENT_STOCK", "CREDIT_LIMIT", "CUSTOMER_HAS_DUES"]);
const FIELD_LABELS: Record<string, string> = { customerName: "customer", supplierName: "supplier", staffName: "name", productName: "item", quantity: "qty", paymentMethod: "method", monthlySalary: "salary", purchasePrice: "cost", supplierPhone: "phone", customerPhone: "phone", supplies: "supplies", message: "message" };

function useStepText() {
  const { t } = useTranslation();
  const items = (lines: StepLine[] | undefined) =>
    (lines ?? [])
      .map((l) => `${l.productName} ${l.quantity}${l.unit ? ` ${l.unit}` : ""}${l.price ? ` @ ${formatCurrency(l.price)}` : ""}`)
      .join(", ");
  const money = (v: unknown) => formatCurrency(Number(v ?? 0));
  // "naya naam Ravi Kumar, mobile 98…, bikri rate ₹35": only what changes.
  const changes = (payload: Record<string, unknown>) => {
    const parts: string[] = [];
    const add = (key: string, label: string, isMoney = false) => {
      const v = payload[key];
      if (v !== undefined && v !== null && v !== "") parts.push(`${label} ${isMoney ? money(v) : String(v)}`);
    };
    add("newName", t("ai.workflow.fields.newName"));
    add("phone", t("ai.workflow.fields.mobile"));
    add("address", t("ai.workflow.fields.address"));
    add("gstin", "GSTIN");
    add("department", t("ai.workflow.fields.department"));
    add("salePrice", t("ai.workflow.fields.salePrice"), true);
    add("purchasePrice", t("ai.workflow.fields.cost"), true);
    add("unit", t("ai.workflow.fields.unit"));
    add("reorderLevel", t("ai.workflow.fields.reorderLevel"));
    if (payload.gstPercent !== undefined && payload.gstPercent !== null && payload.gstPercent !== "") parts.push(`GST ${String(payload.gstPercent)}%`);
    add("monthlySalary", t("ai.workflow.fields.salary"), true);
    add("dailyWage", t("ai.workflow.fields.dailyWage"), true);
    if (payload.role) parts.push(t(`team.role.${String(payload.role)}`));
    return parts.length ? `: ${parts.join(", ")}` : "";
  };
  return (step: WorkflowStep): string => {
    const p = step.payload as Record<string, string | undefined>;
    switch (step.type) {
      case "create_customer":
        return t("ai.workflow.title.create_customer", { name: p.name });
      case "create_supplier":
        return t("ai.workflow.title.create_supplier", { name: p.name });
      case "create_product":
        return t("ai.workflow.title.create_product", { name: p.name });
      case "record_purchase":
        return t("ai.workflow.title.record_purchase", { party: p.supplierName, items: items(step.payload.items) });
      case "request_supplier":
        return t("ai.workflow.title.request_supplier", { party: p.supplierName, items: items(step.payload.items) });
      case "create_bill":
        return t("ai.workflow.title.create_bill", { party: p.customerName || t("ai.workflow.counterSale"), items: items(step.payload.items) });
      case "create_order":
        return t("ai.workflow.title.create_order", { party: p.customerName, items: items(step.payload.items) });
      case "mark_attendance":
        return t("ai.workflow.title.mark_attendance", { name: p.staffName, status: String(p.status ?? "").replace("_", " "), date: p.date });
      case "create_staff":
        return t("ai.workflow.title.create_staff", { name: p.name, department: p.department ? ` · ${p.department}` : "" });
      case "receive_payment":
        return t("ai.workflow.title.receive_payment", { party: p.customerName, amount: money(step.payload.amount), bill: p.billNumber ? ` (${p.billNumber})` : "" });
      case "pay_supplier":
        return t("ai.workflow.title.pay_supplier", { party: p.supplierName, amount: money(step.payload.amount) });
      case "add_expense":
        return t("ai.workflow.title.add_expense", {
          amount: money(step.payload.amount),
          category: t(`expenses.category.${p.category ?? "other"}`),
          note: p.note ? ` · ${p.note}` : "",
        });
      case "edit_bill":
        return t("ai.workflow.title.edit_bill", { bill: p.billNumber, items: items(step.payload.items) });
      case "cancel_bill":
        return t("ai.workflow.title.cancel_bill", { bill: p.billNumber, reason: p.reason ? ` · ${p.reason}` : "" });
      case "bill_order":
        return t("ai.workflow.title.bill_order", { party: p.customerName });
      case "update_customer":
      case "update_supplier":
      case "update_product":
      case "update_staff":
        return t(`ai.workflow.title.${step.type}`, { name: p.name, changes: changes(step.payload) });
      case "message_customer":
        return t("ai.workflow.title.message_customer", { party: p.customerName });
      case "remove_staff":
      case "remove_customer":
        return t(`ai.workflow.title.${step.type}`, { name: p.name });
      case "adjust_stock": {
        const qty = Math.abs(Number(step.payload.quantity ?? 0));
        const out = p.reason === "damage" || p.direction === "out" || (p.direction === undefined && Number(step.payload.quantity) < 0);
        return t("ai.workflow.title.adjust_stock", { name: p.productName, change: `${out ? "−" : "+"}${qty}` });
      }
    }
  };
}

const inputClass =
  "h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

function StepPreview({ payload }: { payload: Record<string, unknown> }) {
  const { t } = useTranslation();
  return <div className="vm-ai-step-preview">
    {Object.entries(payload).filter(([key, value]) => !/Id$/.test(key) && key !== "wholeBill" && value !== "" && value !== null && (typeof value === "string" || typeof value === "number" || typeof value === "boolean")).map(([key, value]) => <div key={key}>
      <span>{t(`ai.workflow.fields.${FIELD_LABELS[key] ?? key}`, { defaultValue: key.replace(/([A-Z])/g, " $1") })}</span>
      <strong>{typeof value === "boolean" ? t(value ? "common.yes" : "common.no") : String(value)}</strong>
    </div>)}
    {(payload.items as StepLine[] | undefined)?.map((item, index) => <div className="vm-ai-preview-line" key={index}><strong>{item.productName}</strong><span>{item.quantity} {item.unit}{item.price != null ? ` × ${formatCurrency(item.price)}` : ""}</span></div>)}
  </div>;
}

function ReorderPreview({ draft, onChange }: { draft: Record<string, unknown>; onChange: (value: string | number) => void }) {
  const { t } = useTranslation();
  const products = useQuery({ queryKey: ["products"], queryFn: () => listProducts(), staleTime: 30_000 });
  const stock = useQuery({ queryKey: ["stock-levels"], queryFn: getStockLevels, staleTime: 30_000 });
  const product = products.data?.find(item => draft.productId ? item._id === draft.productId : item.name.trim().toLowerCase() === String(draft.name ?? "").trim().toLowerCase());
  const quantity = product && stock.data ? stock.data[product._id]?.total ?? 0 : undefined;
  const minimum = product?.reorderLevel;
  const low = quantity !== undefined && minimum !== undefined && quantity <= minimum;
  const proposed = Number(draft.reorderLevel);
  const [presets] = useState(() => Number.isFinite(proposed) && proposed > 0 ? [...new Set([Math.round(proposed * .8), proposed, Math.round(proposed * 1.2)])] : [0, 5, 10]);
  return <div className="vm-ai-reorder">
    <div className="vm-ai-reorder-caption"><span>{product?.sku ? `SKU #${product.sku}` : t("ai.workflow.fields.reorderLevel")}</span><span className={low ? "vm-ai-stock-badge is-low" : "vm-ai-stock-badge"}>{t(low ? "ai.chatUi.lowStock" : "ai.chatUi.minimumStock")}</span></div>
    <div className="vm-ai-stock-stats">
      <div><span>{t("ai.chatUi.currentStock")}</span><strong>{quantity ?? "—"} <small>{product?.unit}</small></strong></div>
      <div><span>{t("ai.chatUi.currentMinimum")}</span><strong>{minimum ?? "—"} <small>{product?.unit}</small></strong></div>
      <label><span>{t("ai.chatUi.proposedMinimum")}</span><input aria-label={t("ai.chatUi.proposedMinimum")} inputMode="decimal" type="number" min="0" value={String(draft.reorderLevel ?? "")} onChange={event => onChange(event.target.value)} /></label>
    </div>
    <div className="vm-ai-quantity-presets">{presets.map(value => <button type="button" key={value} aria-pressed={proposed === value} onClick={() => onChange(value)}>{value}</button>)}</div>
    {(products.isError || stock.isError || (!products.isPending && !product)) && <p className="vm-ai-stock-unavailable">{t("ai.chatUi.stockUnavailable")}</p>}
  </div>;
}

/** Editable details of the open step. */
/** Cards that open as a form: every field shows, so the owner sees what they can add. */
const FORM_TYPES = new Set<StepType>(["create_customer", "create_supplier", "create_staff", "create_product", "receive_payment", "pay_supplier", "add_expense", "update_customer", "update_supplier", "update_staff"]);
/** Fields a card can't be confirmed without. */
const REQUIRED: Partial<Record<StepType, string[]>> = {
  create_customer: ["name"],
  create_supplier: ["name"],
  create_staff: ["name"],
  create_product: ["name"],
  receive_payment: ["customerName", "amount"],
  pay_supplier: ["supplierName", "amount"],
  add_expense: ["amount"],
  update_customer: ["name"],
  update_supplier: ["name"],
};
const FIELD_LABEL: Record<string, string> = { customerName: "customer", supplierName: "supplier", name: "name", amount: "amount" };
const isBlank = (v: unknown) => v === undefined || v === null || String(v).trim() === "";
function missingRequired(type: StepType, draft: Record<string, unknown>): string | null {
  return (REQUIRED[type] ?? []).find((key) => isBlank(draft[key])) ?? null;
}

function StepEditor({ step, draft, setDraft }: { step: WorkflowStep; draft: Record<string, unknown>; setDraft: (next: Record<string, unknown>) => void }) {
  const { t } = useTranslation();
  const set = (key: string, value: unknown) => setDraft({ ...draft, [key]: value });
  const form = FORM_TYPES.has(step.type);
  const required = REQUIRED[step.type] ?? [];
  const text = (key: string, label: string, opts: { inputMode?: "tel" | "decimal" | "email"; placeholder?: string; contact?: boolean } = {}) => (
    <label className="block min-w-0 text-xs font-medium text-text-muted">
      {label}
      {required.includes(key) ? <span className="ml-0.5 text-danger" aria-hidden="true">*</span> : null}
      {opts.contact ? (
        <span className="mt-1 flex gap-1.5">
          <input
            value={draft[key] === undefined || draft[key] === null ? "" : String(draft[key])}
            onChange={(e) => set(key, e.target.value)}
            inputMode="tel"
            placeholder={opts.placeholder ?? (form ? t("ai.workflow.optionalHint") : undefined)}
            className={inputClass}
          />
          <ContactPickButton className="rounded-lg border border-border" onPick={(contact) => setDraft({ ...draft, [key]: contact.phone, ...(isBlank(draft.name) && contact.name ? { name: contact.name } : {}) })} />
        </span>
      ) : (
      <input
        aria-required={required.includes(key) || undefined}
        value={draft[key] === undefined || draft[key] === null ? "" : String(draft[key])}
        onChange={(e) => set(key, opts.inputMode === "decimal" && e.target.value === "" && key !== "reorderLevel" ? undefined : e.target.value)}
        inputMode={opts.inputMode}
        placeholder={opts.placeholder ?? (form && !required.includes(key) ? t("ai.workflow.optionalHint") : undefined)}
        className={clsx(inputClass, "mt-1")}
      />
      )}
    </label>
  );

  if (step.type === "create_customer" || step.type === "create_supplier") {
    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {text("name", t("ai.workflow.fields.name"))}
        {text("phone", t("ai.workflow.fields.phone"), { contact: true })}
        {text("email", t("ai.workflow.fields.email"), { inputMode: "email" })}
        {text("gstin", t("ai.workflow.fields.gstin"))}
        <div className="sm:col-span-2">{text("address", t("ai.workflow.fields.address"))}</div>
        {step.type === "create_supplier" && !step.askSupplies ? (
          <div className="sm:col-span-2">{text("supplies", t("ai.workflow.fields.supplies"), { placeholder: t("suppliers.addSupplierModal.suppliesPlaceholder") })}</div>
        ) : null}
      </div>
    );
  }
  if (step.type === "receive_payment" || step.type === "pay_supplier") {
    const customer = step.type === "receive_payment";
    return (
      <div className="grid grid-cols-2 gap-2">
        {text(customer ? "customerName" : "supplierName", customer ? t("ai.workflow.fields.customer") : t("ai.workflow.fields.supplier"))}
        {text("amount", t("ai.workflow.fields.amount"), { inputMode: "decimal" })}
        <label className="col-span-2 block min-w-0 text-xs font-medium text-text-muted sm:col-span-1">
          {t("ai.workflow.fields.method")}
          <select value={String(draft.paymentMethod ?? "cash")} onChange={(e) => set("paymentMethod", e.target.value)} className={clsx(inputClass, "mt-1")}>
            {(["cash", "upi", "bank_transfer", "cheque"] as const).map((m) => (
              <option key={m} value={m}>
                {t(`ai.workflow.method.${m}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }
  if (step.type === "add_expense") {
    return (
      <div className="grid grid-cols-2 gap-2">
        {text("amount", t("ai.workflow.fields.amount"), { inputMode: "decimal" })}
        <label className="block min-w-0 text-xs font-medium text-text-muted">
          {t("ai.workflow.fields.category")}
          <select value={String(draft.category ?? "other")} onChange={(e) => set("category", e.target.value)} className={clsx(inputClass, "mt-1")}>
            {["rent", "salary", "electricity", "transport", "tea_food", "repairs", "phone_internet", "packing", "shop_supplies", "bank_charges", "other"].map((c) => (
              <option key={c} value={c}>
                {t(`expenses.category.${c}`)}
              </option>
            ))}
          </select>
        </label>
        <div className="col-span-2">{text("note", t("ai.workflow.fields.note"))}</div>
      </div>
    );
  }
  if (step.type === "cancel_bill") {
    return (
      <div className="grid grid-cols-2 gap-2">
        {text("billNumber", t("ai.workflow.fields.billNumber"))}
        {text("reason", t("ai.workflow.fields.reason"))}
      </div>
    );
  }
  if (step.type === "bill_order") {
    return <div className="grid grid-cols-1 gap-2">{text("customerName", t("ai.workflow.fields.customer"))}</div>;
  }
  if (step.type === "update_customer" || step.type === "update_supplier") {
    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {text("name", t("ai.workflow.fields.name"))}
        {text("newName", t("ai.workflow.fields.newName"))}
        {text("phone", t("ai.workflow.fields.phone"), { contact: true })}
        {text("email", t("ai.workflow.fields.email"), { inputMode: "email" })}
        {text("gstin", t("ai.workflow.fields.gstin"))}
        <div className="sm:col-span-2">{text("address", t("ai.workflow.fields.address"))}</div>
        {step.type === "update_supplier" ? <div className="sm:col-span-2">{text("supplies", t("ai.workflow.fields.supplies"))}</div> : null}
      </div>
    );
  }
  if (step.type === "update_product") {
    return (
      <div className="grid grid-cols-2 gap-2">
        {text("name", t("ai.workflow.fields.item"))}
        {text("newName", t("ai.workflow.fields.newName"))}
        {text("salePrice", t("ai.workflow.fields.salePrice"), { inputMode: "decimal" })}
        {text("purchasePrice", t("ai.workflow.fields.cost"), { inputMode: "decimal" })}
        {text("gstPercent", t("ai.workflow.fields.gst"), { inputMode: "decimal" })}
        {draft.reorderLevel !== undefined && text("reorderLevel", t("ai.workflow.fields.reorderLevel"), { inputMode: "decimal" })}
      </div>
    );
  }
  if (step.type === "update_staff") {
    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {text("name", t("ai.workflow.fields.name"))}
        {text("newName", t("ai.workflow.fields.newName"))}
        {text("phone", t("ai.workflow.fields.phone"), { inputMode: "tel" })}
        {text("department", t("ai.workflow.fields.department"))}
      </div>
    );
  }
  if (step.type === "adjust_stock") {
    const qty = Math.abs(Number(draft.quantity ?? 0)) || "";
    const out = draft.reason === "damage" || draft.direction === "out" || (draft.direction === undefined && Number(draft.quantity) < 0);
    return (
      <div className="grid grid-cols-2 gap-2">
        <div className="col-span-2">{text("productName", t("ai.workflow.fields.item"))}</div>
        <label className="block min-w-0 text-xs font-medium text-text-muted">
          {t("ai.workflow.fields.qty")}
          <input
            value={qty}
            onChange={(e) => set("quantity", e.target.value === "" ? undefined : Math.abs(Number(e.target.value)))}
            inputMode="decimal"
            className={clsx(inputClass, "mt-1 tabular-nums")}
          />
        </label>
        <label className="block min-w-0 text-xs font-medium text-text-muted">
          {t("ai.workflow.fields.direction")}
          <select
            value={out ? "out" : "in"}
            onChange={(e) => setDraft({ ...draft, direction: e.target.value, ...(e.target.value === "in" && draft.reason === "damage" ? { reason: "adjustment" } : {}) })}
            className={clsx(inputClass, "mt-1")}
          >
            <option value="out">{t("ai.workflow.stockOut")}</option>
            <option value="in">{t("ai.workflow.stockIn")}</option>
          </select>
        </label>
      </div>
    );
  }
  if (step.type === "create_staff") {
    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {text("name", t("ai.workflow.fields.name"))}
        {text("phone", t("ai.workflow.fields.phone"), { contact: true })}
        {text("department", t("ai.workflow.fields.department"), { placeholder: t("ai.workflow.fields.departmentHint") })}
        {text("monthlySalary", t("ai.workflow.fields.salary"), { inputMode: "decimal" })}
        {text("dailyWage", t("ai.workflow.fields.dailyWage"), { inputMode: "decimal" })}
        <label className="block min-w-0 text-xs font-medium text-text-muted">
          {t("ai.workflow.fields.role")}
          <select value={String(draft.role ?? "WAREHOUSE_STAFF")} onChange={(e) => set("role", e.target.value)} className={clsx(inputClass, "mt-1")}>
            {(["WAREHOUSE_STAFF", "SALESMAN", "MANAGER"] as const).map((r) => (
              <option key={r} value={r}>
                {t(`team.role.${r}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }
  if (step.type === "create_product") {
    return (
      <div className="grid grid-cols-2 gap-2">
        {text("name", t("ai.workflow.fields.item"))}
        {text("unit", t("ai.workflow.fields.unit"), { placeholder: "kg / pcs" })}
        {text("purchasePrice", t("ai.workflow.fields.cost"), { inputMode: "decimal" })}
        {text("salePrice", t("ai.workflow.fields.salePrice"), { inputMode: "decimal" })}
      </div>
    );
  }
  if (step.type === "record_purchase" || step.type === "request_supplier" || step.type === "create_bill" || step.type === "create_order" || step.type === "edit_bill") {
    const toSupplier = step.type === "record_purchase" || step.type === "request_supplier";
    const partyKey = toSupplier ? "supplierName" : step.type === "edit_bill" ? "billNumber" : "customerName";
    const lines = (draft.items as StepLine[] | undefined) ?? [];
    const setLine = (i: number, patch: Partial<StepLine>) => set("items", lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
    const num = (v: string) => (v === "" ? undefined : Number(v));
    return (
      <div className="space-y-2">
        {text(partyKey, toSupplier ? t("ai.workflow.fields.supplier") : step.type === "edit_bill" ? t("ai.workflow.fields.billNumber") : t("ai.workflow.fields.customer"), {
          placeholder: step.type === "create_bill" ? t("ai.workflow.counterSale") : undefined,
        })}
        <div className="space-y-1.5">
          {lines.map((line, i) => (
            <div key={i} className="vm-ai-line-fields grid grid-cols-[minmax(0,1fr)_4.5rem_4rem_5rem] gap-1.5">
              <label className="vm-ai-line-item block min-w-0 text-xs font-medium text-text-muted"><span>{t("ai.workflow.fields.item")}</span><input value={line.productName} onChange={(e) => setLine(i, { productName: e.target.value })} aria-label={t("ai.workflow.fields.item")} className={clsx(inputClass, "mt-1")} /></label>
              <label className="block min-w-0 text-xs font-medium text-text-muted"><span>{t("ai.workflow.fields.qty")}</span><input value={line.quantity ?? ""} onChange={(e) => setLine(i, { quantity: Number(e.target.value) })} inputMode="decimal" aria-label={t("ai.workflow.fields.qty")} className={clsx(inputClass, "mt-1 tabular-nums")} /></label>
              <label className="block min-w-0 text-xs font-medium text-text-muted"><span>{t("ai.workflow.fields.unit")}</span><input value={line.unit ?? ""} onChange={(e) => setLine(i, { unit: e.target.value || undefined })} aria-label={t("ai.workflow.fields.unit")} className={clsx(inputClass, "mt-1")} /></label>
              <label className="block min-w-0 text-xs font-medium text-text-muted"><span>{step.type === "record_purchase" ? t("ai.workflow.fields.cost") : t("ai.workflow.fields.rate")}</span><input
                value={line.price ?? ""}
                onChange={(e) => setLine(i, { price: num(e.target.value) })}
                inputMode="decimal"
                placeholder={t("ai.workflow.savedPrice")}
                aria-label={t("ai.workflow.fields.rate")}
                className={clsx(inputClass, "mt-1 tabular-nums")}
              /></label>
            </div>
          ))}
        </div>
        {step.type === "request_supplier" ? text("note", t("ai.workflow.fields.note")) : null}
      </div>
    );
  }
  if (step.type === "message_customer") {
    return (
      <div className="space-y-2">
        {text("customerName", t("ai.workflow.fields.customer"))}
        <label className="block text-xs font-medium text-text-muted">
          {t("ai.workflow.fields.message")}
          <textarea
            value={String(draft.message ?? "")}
            onChange={(e) => set("message", e.target.value)}
            rows={4}
            className={clsx(inputClass, "mt-1 h-auto py-2 leading-relaxed")}
          />
        </label>
      </div>
    );
  }
  return null;
}

/** Adding an item, one small step at a time: name → price → stock → photo. Each says what it's for; all but the name can be skipped. */
const PRODUCT_STAGES = ["basic", "price", "stock", "photo"] as const;

function ProductWizard({ draft, setDraft, stage, setStage }: { draft: Record<string, unknown>; setDraft: (next: Record<string, unknown>) => void; stage: number; setStage: (stage: number) => void }) {
  const { t } = useTranslation();
  const [uploading, setUploading] = useState(false);
  const key = PRODUCT_STAGES[stage];
  const set = (field: string, value: unknown) => setDraft({ ...draft, [field]: value });
  const field = (name: string, label: string, opts: { inputMode?: "decimal"; placeholder?: string; required?: boolean } = {}) => (
    <label className="block min-w-0 text-xs font-medium text-text-muted">
      {label}
      {opts.required ? <span className="ml-0.5 text-danger" aria-hidden="true">*</span> : null}
      <input
        aria-required={opts.required || undefined}
        value={draft[name] === undefined || draft[name] === null ? "" : String(draft[name])}
        onChange={(e) => set(name, e.target.value === "" ? undefined : e.target.value)}
        inputMode={opts.inputMode}
        placeholder={opts.placeholder ?? (opts.required ? undefined : t("ai.workflow.optionalHint"))}
        className={clsx(inputClass, "mt-1")}
      />
    </label>
  );
  const unit = String(draft.unit ?? "").trim();
  const photo = typeof draft.imageUrl === "string" && draft.imageUrl ? draft.imageUrl : null;
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadProductImage(file);
      setDraft({ ...draft, imageUrl: url });
    } catch (err) {
      showError(err instanceof ApiError && err.status === 503 ? err.message : t("ai.workflow.product.uploadFailed"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <ol className="mb-3 grid grid-cols-4 gap-1.5" aria-label={t("ai.workflow.product.stepOf", { n: stage + 1, total: PRODUCT_STAGES.length })}>
        {PRODUCT_STAGES.map((name, i) => (
          <li key={name}>
            <button
              type="button"
              onClick={() => (i === 0 || !isBlank(draft.name) ? setStage(i) : undefined)}
              aria-current={i === stage ? "step" : undefined}
              className="flex w-full flex-col items-center gap-1 rounded-md py-1 text-[11px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className={clsx("h-1.5 w-full rounded-full", i <= stage ? "bg-primary" : "bg-border")} />
              <span className={i === stage ? "text-primary" : "text-text-muted"}>{t(`ai.workflow.product.stages.${name}`)}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mb-3 rounded-lg bg-primary/5 px-3 py-2 text-[13px] leading-relaxed text-text">
        <span className="font-semibold">{t("ai.workflow.product.stepOf", { n: stage + 1, total: PRODUCT_STAGES.length })} · </span>
        {t(`ai.workflow.product.help.${key}`)}
      </p>
      {key === "basic" ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_8rem]">
          {field("name", t("ai.workflow.fields.item"), { required: true })}
          {field("unit", t("ai.workflow.fields.unit"), { placeholder: "kg / pcs / litre" })}
        </div>
      ) : key === "price" ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {field("purchasePrice", t("ai.workflow.fields.cost"), { inputMode: "decimal" })}
          {field("salePrice", t("ai.workflow.fields.salePrice"), { inputMode: "decimal" })}
          <label className="col-span-2 block min-w-0 text-xs font-medium text-text-muted sm:col-span-1">
            {t("ai.workflow.product.gst")}
            <select value={draft.gstPercent === undefined || draft.gstPercent === null ? "" : String(draft.gstPercent)} onChange={(e) => set("gstPercent", e.target.value === "" ? undefined : e.target.value)} className={clsx(inputClass, "mt-1")}>
              <option value="">{t("ai.workflow.optionalHint")}</option>
              {[0, 3, 5, 12, 18, 28].map((rate) => <option key={rate} value={rate}>{rate}%</option>)}
            </select>
          </label>
        </div>
      ) : key === "stock" ? (
        <div className="max-w-xs">{field("openingStock", `${t("ai.workflow.product.openingStock")}${unit ? ` (${t("ai.workflow.product.stockUnit", { unit })})` : ""}`, { inputMode: "decimal", placeholder: "0" })}</div>
      ) : (
        <div className="flex items-center gap-3">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-surface-muted">
            {photo ? <img src={photo} alt={String(draft.name ?? "")} className="h-full w-full object-cover" /> : uploading ? <Loader2 size={20} className="animate-spin text-text-muted" /> : <ImagePlus size={22} className="text-text-muted" aria-hidden="true" />}
          </div>
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            <label className={clsx("inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/5 px-3 text-sm font-semibold text-primary hover:bg-primary/10 focus-within:ring-2 focus-within:ring-primary/40", uploading && "pointer-events-none opacity-60")}>
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} aria-hidden="true" />}
              {uploading ? t("ai.workflow.product.uploading") : photo ? t("ai.workflow.product.changePhoto") : t("ai.workflow.product.uploadPhoto")}
              <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            {photo ? (
              <button type="button" onClick={() => set("imageUrl", undefined)} className="text-xs font-medium text-text-muted underline-offset-2 hover:underline">{t("ai.workflow.product.removePhoto")}</button>
            ) : (
              <span className="text-xs text-text-muted">{t("ai.workflow.product.noPhoto")}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Clean up edits before sending: numbers as numbers, empty text dropped. */
function cleanPayload(draft: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(draft)) {
    if (value === "" || value === undefined || value === null) continue;
    if (key === "items" && Array.isArray(value)) {
      out.items = (value as StepLine[]).map((l) => ({
        productName: l.productName,
        quantity: Number(l.quantity),
        ...(l.unit ? { unit: l.unit } : {}),
        ...(l.price !== undefined && String(l.price) !== "" ? { price: Number(l.price) } : {}),
      }));
    } else if (["purchasePrice", "salePrice", "paidAmount", "monthlySalary", "dailyWage", "amount", "quantity", "reorderLevel", "openingStock", "gstPercent"].includes(key)) {
      out[key] = Number(value);
    } else out[key] = value;
  }
  return out;
}

function ActiveStep({ message, step, index, total }: { message: AiChatMessage; step: WorkflowStep; index: number; total: number }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const stepText = useStepText();
  const [draft, setDraft] = useState<Record<string, unknown>>(() => structuredClone(step.payload));
  const [warning, setWarning] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const wizard = step.type === "create_product";
  const [stage, setStage] = useState(0);
  const lastStage = !wizard || stage === PRODUCT_STAGES.length - 1;
  // Munshi filled the card from what the owner said: show it (what the owner typed is kept on top).
  const serverPayload = JSON.stringify(step.payload);
  useEffect(() => {
    setDraft((previous) => {
      const next = structuredClone(step.payload) as Record<string, unknown>;
      for (const [key, value] of Object.entries(previous)) if (isBlank(next[key]) && !isBlank(value)) next[key] = value;
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverPayload]);
  const form = FORM_TYPES.has(step.type);
  const missing = missingRequired(step.type, draft);
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["ai-chat-messages"] });
    // What a step changes shows up elsewhere in the app right away.
    for (const key of ["customers", "suppliers", "products", "purchases", "invoices", "stock-levels", "dashboard-summary", "orders", "staff", "departments", "expenses", "daybook"]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  const confirm = useMutation({
    mutationFn: ({ force, payload }: { force: boolean; payload?: Record<string, unknown> }) =>
      confirmStep(message._id, step.id, { payload: payload ?? cleanPayload(draft), force }),
    onSuccess: () => {
      setWarning(null);
      refresh();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code && FORCE_CODES.has(err.code)) {
        setWarning(t(`ai.workflow.warning.${err.code}`, { defaultValue: err.message }));
        return;
      }
      showError(err instanceof ApiError ? err.message : t("ai.aiChatPanel.couldNotConfirmAction"));
    },
  });
  const skip = useMutation({
    mutationFn: () => dismissStep(message._id, step.id),
    onSuccess: refresh,
    onError: (err) => showError(err instanceof ApiError ? err.message : t("ai.aiChatPanel.couldNotDismissAction")),
  });
  const busy = confirm.isPending || skip.isPending;
  const editable = step.type !== "mark_attendance" && step.type !== "remove_staff" && step.type !== "remove_customer";
  // A ready message needs a mobile to go straight to the person: supplier request or customer message.
  const phoneKey = step.type === "message_customer" ? "customerPhone" : "supplierPhone";
  const partyName = String(draft.supplierName ?? draft.customerName ?? "");

  return (
    <li data-single={total === 1} className="vm-ai-active-step rounded-xl border border-primary/40 bg-surface p-3">
      <div className="vm-ai-step-heading flex items-start gap-2.5">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text">{step.type === "update_product" && draft.reorderLevel !== undefined ? String(draft.name ?? "") : stepText({ ...step, payload: draft as WorkflowStep["payload"] })}</p>
          {step.auto ? <p className="mt-0.5 text-xs text-text-muted">{t("ai.workflow.autoAdded")}</p> : null}
        </div>
        <span className="shrink-0 text-xs font-medium tabular-nums text-text-muted">
          {index + 1}/{total}
        </span>
      </div>

      {editable ? (
        <div className="vm-ai-step-details mt-3">
          {wizard ? <ProductWizard draft={draft} setDraft={setDraft} stage={stage} setStage={setStage} /> : form ? <><StepEditor step={step} draft={draft} setDraft={setDraft} /><p className="mt-2 text-xs text-text-muted">{t("ai.workflow.formHint")}</p></> : editing ? <StepEditor step={step} draft={draft} setDraft={setDraft} /> : step.type === "update_product" && draft.reorderLevel !== undefined ? <><ReorderPreview draft={draft} onChange={value => setDraft(previous => ({ ...previous, reorderLevel: value }))} /><StepPreview payload={Object.fromEntries(Object.entries(draft).filter(([key]) => !["name", "reorderLevel"].includes(key)))} /></> : <StepPreview payload={draft} />}
        </div>
      ) : null}

      {step.bill ? <BillBefore bill={step.bill} /> : null}

      {step.type === "create_supplier" && step.askSupplies ? (
        <div className="mt-3 rounded-lg border border-primary/30 bg-primary/5 p-2.5">
          <label className="block min-w-0 text-sm text-text">
            {t("ai.workflow.supplier.askSupplies", { name: String(draft.name ?? "") })}
            <input
              value={String(draft.supplies ?? "")}
              onChange={(e) => setDraft({ ...draft, supplies: e.target.value })}
              placeholder={t("suppliers.addSupplierModal.suppliesPlaceholder")}
              className={clsx(inputClass, "mt-1.5")}
            />
          </label>
        </div>
      ) : null}

      {(step.type === "request_supplier" || step.type === "message_customer") && step.askPhone ? (
        <div className="mt-3 rounded-lg border border-warning/40 bg-warning/10 p-2.5">
          <p className="text-sm text-text">{t(step.type === "message_customer" ? "ai.workflow.message.askPhone" : "ai.workflow.request.askPhone", { name: partyName })}</p>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <label className="block min-w-0 flex-1 text-xs font-medium text-text-muted">
              {t("ai.workflow.request.phone", { name: partyName })}
              <span className="mt-1 flex gap-1.5">
                <input
                  value={String(draft[phoneKey] ?? "")}
                  onChange={(e) => setDraft({ ...draft, [phoneKey]: e.target.value })}
                  inputMode="tel"
                  placeholder="98230 45812"
                  className={inputClass}
                />
                <ContactPickButton className="rounded-lg border border-border" onPick={(contact) => setDraft({ ...draft, [phoneKey]: contact.phone })} />
              </span>
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                const rest = cleanPayload(draft);
                delete rest[phoneKey];
                confirm.mutate({ force: false, payload: rest });
              }}
              className="vm-ai-step-skip flex min-h-10 items-center justify-center rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-text-muted outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50"
            >
              {t("ai.workflow.request.withoutPhone")}
            </button>
          </div>
        </div>
      ) : null}

      {warning ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-danger px-3 py-2 text-sm font-medium text-white" role="alert">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{warning}</span>
        </div>
      ) : null}

      {missing ? <p className="mt-2 text-xs font-medium text-danger">{t("ai.workflow.required", { field: t(`ai.workflow.fields.${FIELD_LABEL[missing] ?? missing}`) })}</p> : null}

      {!lastStage ? (
        <div className="vm-ai-step-actions mt-3 flex flex-wrap gap-2">
          {stage === 0 ? (
            <button type="button" onClick={() => skip.mutate()} disabled={busy} className="vm-ai-step-skip flex min-h-10 items-center justify-center gap-1 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-text-muted outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50">
              {skip.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
              {t("ai.workflow.skip")}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setStage(stage - 1)} className="vm-ai-step-skip flex min-h-10 items-center justify-center gap-1 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-text-muted outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40">
                <ArrowLeft size={14} aria-hidden="true" />
                {t("ai.workflow.product.back")}
              </button>
              <button type="button" onClick={() => { setDraft({ ...draft, ...(stage === 1 ? { purchasePrice: undefined, salePrice: undefined, gstPercent: undefined } : { openingStock: undefined }) }); setStage(stage + 1); }} className="vm-ai-step-skip flex min-h-10 items-center justify-center rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-text-muted outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40">
                {t("ai.workflow.product.skipStep")}
              </button>
            </>
          )}
          <button type="button" onClick={() => setStage(stage + 1)} disabled={Boolean(missing)} className="vm-ai-step-confirm flex min-h-10 flex-[1.4] items-center justify-center gap-1 rounded-lg bg-primary px-3 text-sm font-semibold text-on-primary outline-none hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50">
            {t("ai.workflow.product.next")}
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      ) : (
      <div className="vm-ai-step-actions mt-3 flex flex-wrap gap-2">
        {wizard ? (
          <button type="button" onClick={() => setStage(stage - 1)} disabled={busy} className="vm-ai-step-skip flex min-h-10 items-center justify-center gap-1 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-text-muted outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50">
            <ArrowLeft size={14} aria-hidden="true" />
            {t("ai.workflow.product.back")}
          </button>
        ) : null}
        {editable && !form && <button type="button" className="vm-ai-step-edit" disabled={busy} onClick={() => setEditing(value => !value)} aria-expanded={editing}><Pencil size={12} aria-hidden="true" />{t(editing ? "ai.chatUi.doneEditing" : "ai.workflow.edit")}</button>}
        {wizard ? null : <button
          type="button"
          onClick={() => skip.mutate()}
          disabled={busy}
          className="vm-ai-step-skip flex min-h-10 items-center justify-center gap-1 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-text-muted outline-none transition-colors hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50"
        >
          {skip.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
          {t("ai.workflow.skip")}
        </button>}
        <button
          type="button"
          onClick={() => confirm.mutate({ force: Boolean(warning) })}
          disabled={busy || Boolean(missing) || (step.type === "update_product" && draft.reorderLevel !== undefined && (!String(draft.reorderLevel).trim() || !Number.isFinite(Number(draft.reorderLevel)) || Number(draft.reorderLevel) < 0))}
          className={clsx(
            "vm-ai-step-confirm flex min-h-10 flex-[1.4] items-center justify-center gap-1 rounded-lg px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50",
            warning ? "bg-danger text-white hover:bg-danger/90" : "bg-primary text-on-primary hover:bg-primary-hover"
          )}
        >
          {confirm.isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} aria-hidden="true" />}
          {warning
            ? t("ai.workflow.anyway")
            : step.type === "update_product" && draft.reorderLevel !== undefined
              ? t("ai.chatUi.setMinimum")
              : step.type === "request_supplier"
                ? t("ai.workflow.request.prepare")
                : step.type === "message_customer"
                  ? t("ai.workflow.message.prepare")
                  : wizard
                    ? t("ai.workflow.product.add")
                    : t("ai.workflow.confirm")}
        </button>
      </div>
      )}
    </li>
  );
}

/**
 * A supplier request that's ready: send it on WhatsApp (to their saved mobile,
 * or pick the contact there) or, when the supplier's number is a VoiceMunshi
 * business, straight into the in-app chat with them.
 */
const whatsappClass =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-semibold text-white shadow-sm outline-none transition-colors hover:bg-[#1EBE5A] focus-visible:ring-2 focus-visible:ring-[#25D366]/40";
const inAppClass =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-on-primary shadow-sm outline-none transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60";

function SupplierRequestActions({ message, step }: { message: AiChatMessage; step: WorkflowStep }) {
  const toCustomer = step.type === "message_customer";
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [chatId, setChatId] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const savePhone = useMutation({
    mutationFn: () => addSupplierPhone(message._id, step.id, phone),
    onSuccess: () => {
      setPhone("");
      void queryClient.invalidateQueries({ queryKey: ["ai-chat-messages"] });
      void queryClient.invalidateQueries({ queryKey: [toCustomer ? "customers" : "suppliers"] });
    },
    onError: (err) => showError(err instanceof ApiError ? err.message : t("ai.workflow.request.sendFailed")),
  });
  const supplier = String(step.payload.supplierName ?? step.payload.customerName ?? "");
  const text = toCustomer
    ? customerMessageText(step)
    : supplierRequestText(step, {
        greeting: t("ai.workflow.request.greeting", { name: supplier }),
        ask: t("ai.workflow.request.ask"),
        reply: t("ai.workflow.request.reply"),
        note: t("ai.workflow.request.note"),
      });
  const mobile = indianMobile(step.share?.phone);

  const sendInApp = useMutation({
    mutationFn: async () => {
      const conversation = await startChat({ contactKind: toCustomer ? "customer" : "supplier", contactId: step.resultId! });
      // The step id keeps a double tap from sending the request twice.
      await sendChatMessage(conversation._id, { clientId: `${toCustomer ? "customer-message" : "supplier-request"}-${step.id}`, kind: "text", text });
      return conversation._id;
    },
    onSuccess: (id) => setChatId(id),
    onError: (err) => showError(err instanceof ApiError ? err.message : t("ai.workflow.request.sendFailed")),
  });

  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          className={whatsappClass}
          onClick={() => window.open(mobile ? whatsappLink(mobile, text) : `https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener")}
        >
          <MessageCircle size={14} aria-hidden="true" />
          {t("ai.workflow.request.whatsapp")}
        </button>
        {step.share?.onApp && step.resultId ? (
          chatId ? (
            <button type="button" className={inAppClass} onClick={() => navigate(`/app/chats/${chatId}`)}>
              <MessagesSquare size={14} aria-hidden="true" />
              {t("ai.workflow.request.openChat")}
            </button>
          ) : (
            <button type="button" className={inAppClass} disabled={sendInApp.isPending} onClick={() => sendInApp.mutate()}>
              {sendInApp.isPending ? <Loader2 size={14} className="animate-spin" /> : <MessagesSquare size={14} aria-hidden="true" />}
              {t("ai.workflow.request.inApp")}
            </button>
          )
        ) : null}
      </div>
      {chatId ? <p className="text-xs font-medium text-success">{t("ai.workflow.request.sent", { name: supplier })}</p> : null}
      {!mobile ? (
        <form
          className="rounded-lg border border-warning/40 bg-warning/10 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (phone.trim()) savePhone.mutate();
          }}
        >
          <label className="block text-xs text-text">
            {t("ai.workflow.request.addPhone", { name: supplier })}
            <div className="mt-1.5 flex gap-1.5">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                placeholder="98230 45812"
                aria-label={t("ai.workflow.request.phone", { name: supplier })}
                className={clsx(inputClass, "h-9")}
              />
              <ContactPickButton className="rounded-lg border border-border" onPick={(contact) => setPhone(contact.phone)} />
              <button type="submit" disabled={!phone.trim() || savePhone.isPending} className={clsx(linkClass, "shrink-0")}>
                {savePhone.isPending ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} className="text-icon" aria-hidden="true" />}
                {t("ai.workflow.request.savePhone")}
              </button>
            </div>
          </label>
        </form>
      ) : null}
    </div>
  );
}

/** edit_bill / cancel_bill: what the bill says now, and the bill itself one tap away (it can be edited there too). */
function BillBefore({ bill }: { bill: StepBill }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<Invoice | null>(null);
  const load = useMutation({
    mutationFn: () => getInvoice(bill.id),
    onSuccess: setOpen,
    onError: (err) => showError(err instanceof ApiError ? err.message : t("ai.workflow.openFailed")),
  });
  const lines = bill.items.map((i) => `${i.productName} ${i.quantity}${i.unit ? ` ${i.unit}` : ""}${i.price != null ? ` @ ₹${i.price}` : ""}`).join(", ");
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-muted p-2.5">
      <p className="min-w-0 flex-1 text-xs text-text-muted">
        {t("ai.workflow.bill.before", { bill: bill.number, items: lines, total: `₹${Math.round(bill.total).toLocaleString("en-IN")}` })}
      </p>
      <button type="button" onClick={() => load.mutate()} disabled={load.isPending} className={linkClass}>
        {load.isPending ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} className="text-icon" aria-hidden="true" />}
        {t("ai.workflow.bill.open")}
      </button>
      <InvoiceDetailModal invoice={open} onClose={() => setOpen(null)} />
    </div>
  );
}

const BILL_STEPS = new Set<StepType>(["create_bill", "edit_bill", "cancel_bill", "bill_order"]);
const PURCHASE_STEPS = new Set<StepType>(["record_purchase", "pay_supplier"]);
const CUSTOMER_STEPS = new Set<StepType>(["create_customer", "update_customer", "receive_payment"]);
const PRODUCT_STEPS = new Set<StepType>(["create_product", "update_product", "adjust_stock"]);

const linkClass =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-text outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60";

/**
 * "Dekhein" / "Badlein" on every done step: bills, purchases, orders and
 * customers open right here in the chat (the bill view can also edit or cancel
 * it); items, staff, suppliers and expenses open their page in the app.
 */
function StepLinks({ step }: { step: WorkflowStep }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [bill, setBill] = useState<Invoice | null>(null);
  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [editCustomer, setEditCustomer] = useState<EditableCustomer | null>(null);
  const id = step.resultId;

  const open = useMutation({
    mutationFn: async (what: "view" | "edit") => {
      if (!id) return;
      if (BILL_STEPS.has(step.type)) setBill(await getInvoice(id));
      else if (PURCHASE_STEPS.has(step.type)) setPurchase(await getPurchase(id));
      else if (step.type === "create_order") setOrder(await getOrder(id));
      else if (CUSTOMER_STEPS.has(step.type)) {
        if (what === "view") setCustomerId(id);
        else setEditCustomer((await getCustomerPortfolio(id)).customer as EditableCustomer);
      }
    },
    onError: (err) => showError(err instanceof ApiError ? err.message : t("ai.workflow.openFailed")),
  });

  // Pages in the app (closes Munshi on phones, since it's a page of its own there).
  const page =
    PRODUCT_STEPS.has(step.type) && id
      ? `/app/inventory/${id}/edit`
      : (step.type === "create_staff" || step.type === "update_staff") && id
        ? `/app/staff/${id}/edit`
        : step.type === "mark_attendance"
          ? "/app/staff"
          : step.type === "create_supplier" || step.type === "update_supplier"
            ? "/app/suppliers"
            : step.type === "add_expense"
              ? "/app/cashbook"
              : null;

  const viewLabel = BILL_STEPS.has(step.type)
    ? t("ai.workflow.viewBill")
    : PURCHASE_STEPS.has(step.type)
      ? t("ai.workflow.viewPurchase")
      : step.type === "create_order"
        ? t("ai.workflow.viewOrder")
        : page && (PRODUCT_STEPS.has(step.type) || step.type === "create_staff" || step.type === "update_staff")
          ? t("ai.workflow.openEdit")
          : t("ai.workflow.view");

  const inChat = Boolean(id) && (BILL_STEPS.has(step.type) || PURCHASE_STEPS.has(step.type) || step.type === "create_order" || CUSTOMER_STEPS.has(step.type));
  if (!inChat && !page) return null;

  return (
    <div className="mt-1 flex flex-wrap gap-1.5">
      <button type="button" onClick={() => (inChat ? open.mutate("view") : navigate(page!))} disabled={open.isPending} className={linkClass}>
        {open.isPending ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} className="text-icon" aria-hidden="true" />}
        {viewLabel}
      </button>
      {CUSTOMER_STEPS.has(step.type) && id ? (
        <button type="button" onClick={() => open.mutate("edit")} disabled={open.isPending} className={linkClass}>
          <Pencil size={13} className="text-icon" aria-hidden="true" />
          {t("ai.workflow.edit")}
        </button>
      ) : null}
      <InvoiceDetailModal invoice={bill} onClose={() => setBill(null)} />
      <PurchaseDetailModal purchase={purchase} onClose={() => setPurchase(null)} />
      <OrderDetailModal order={order} onClose={() => setOrder(null)} />
      <PartyPortfolioModal customerId={customerId} onClose={() => setCustomerId(null)} />
      {editCustomer ? <AddCustomerModal open onClose={() => setEditCustomer(null)} customer={editCustomer} /> : null}
    </div>
  );
}

export function WorkflowCard({ message }: { message: AiChatMessage }) {
  const { t } = useTranslation();
  const stepText = useStepText();
  const steps = message.steps ?? [];
  const activeIndex = steps.findIndex((s) => s.status === "pending");
  // Replaced steps aren't work done: they moved to a corrected list further down.
  const live = steps.filter((s) => !s.replaced);
  const done = live.filter((s) => s.status !== "pending").length;
  const confirmed = live.filter((s) => s.status === "confirmed").length;
  const replacedAll = steps.length > 0 && live.length === 0;

  return (
    <div className="vm-ai-workflow mt-2.5">
      <div className={clsx("vm-ai-workflow-heading mb-2 flex items-center gap-2", steps.length === 1 && "vm-ai-workflow-heading--single")}>
        <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">{t("ai.workflow.heading")}</span>
        <div className="vm-ai-workflow-progress h-1 flex-1 overflow-hidden rounded-full bg-surface-variant" role="progressbar" aria-label={t("ai.workflow.heading")} aria-valuemin={0} aria-valuemax={Math.max(1, live.length)} aria-valuenow={done}>
          <div className="h-full rounded-full bg-success transition-all duration-300" style={{ width: `${(done / Math.max(1, live.length)) * 100}%` }} />
        </div>
        <span className="text-xs font-medium tabular-nums text-text-muted">{replacedAll ? t("ai.workflow.listReplaced") : t("ai.workflow.progress", { done, total: live.length })}</span>
      </div>
      <ol className="vm-ai-workflow-steps space-y-1.5">
        {steps.map((step, i) =>
          i === activeIndex ? (
            <ActiveStep key={step.id} message={message} step={step} index={i} total={steps.length} />
          ) : (
            <li key={step.id} data-status={step.status} className="vm-ai-workflow-step flex items-start gap-2.5 px-1 py-1">
              {step.status === "confirmed" ? (
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success text-white">
                  <Check size={12} strokeWidth={3} aria-hidden="true" />
                </span>
              ) : step.status === "dismissed" ? (
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border text-text-muted">
                  <X size={11} aria-hidden="true" />
                </span>
              ) : (
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border text-[11px] font-semibold text-text-muted">{i + 1}</span>
              )}
              <div className="min-w-0 flex-1 text-sm">
                <p className={clsx("vm-ai-step-title", step.status === "dismissed" ? "text-text-muted line-through" : step.status === "pending" ? "text-text-muted" : "text-text")}>
                  {stepText(step)}
                </p>
                {step.status === "confirmed" ? (
                  <p className="vm-ai-step-result text-xs text-success">
                    {t(`ai.workflow.done.${step.type}`)}
                    {step.resultSummary ? ` · ${step.resultSummary}` : ""}
                  </p>
                ) : null}
                {step.status === "confirmed" ? step.type === "request_supplier" || step.type === "message_customer" ? <SupplierRequestActions message={message} step={step} /> : <StepLinks step={step} /> : null}
                {step.status === "dismissed" ? <p className="text-xs text-text-muted">{step.replaced ? t("ai.workflow.replaced") : t("ai.workflow.skipped")}</p> : null}
              </div>
              {step.status === "pending" && step.auto ? <Plus size={14} className="mt-1 shrink-0 text-icon" aria-label={t("ai.workflow.autoAdded")} /> : null}
            </li>
          )
        )}
      </ol>
      {activeIndex < 0 && confirmed > 0 ? <p className="vm-ai-workflow-done mt-2 text-sm font-semibold text-success">{t("ai.workflow.allDone")}</p> : null}
    </div>
  );
}
