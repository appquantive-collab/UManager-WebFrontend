import { apiFetch, apiUpload } from "./api";
import { currentLanguage, type SupportedLanguageCode } from "./i18n";
export { replyMatchesLanguage } from "./ai-chat-language";

export type ActionStatus = "pending" | "confirmed" | "dismissed";
export type ActionType = "mark_attendance" | "create_order";

export interface ProposedAction {
  type: ActionType;
  payload: Record<string, unknown>;
  status: ActionStatus;
  resultSummary?: string;
}

export type StepType =
  | "create_customer"
  | "create_supplier"
  | "create_product"
  | "record_purchase"
  | "request_supplier"
  | "create_bill"
  | "create_order"
  | "mark_attendance"
  | "create_staff"
  | "receive_payment"
  | "pay_supplier"
  | "add_expense"
  | "edit_bill"
  | "cancel_bill"
  | "bill_order"
  | "update_customer"
  | "update_supplier"
  | "update_product"
  | "update_staff"
  | "adjust_stock"
  | "message_customer"
  | "remove_staff"
  | "remove_customer";

export interface StepLine {
  productName: string;
  quantity: number;
  unit?: string;
  price?: number;
}

/** One step of a Munshi AI workflow; confirmed one by one, in order. */
export interface WorkflowStep {
  id: string;
  type: StepType;
  payload: Record<string, unknown> & { items?: StepLine[] };
  status: ActionStatus;
  /** Added by Munshi because a later step needs it (a supplier who isn't saved yet). */
  auto?: boolean;
  /** Replaced by a corrected list further down the chat. */
  replaced?: boolean;
  resultSummary?: string;
  resultId?: string;
  /** request_supplier, once ready: where the request can be sent. */
  share?: StepShare;
  /** request_supplier: the supplier has no mobile saved; the card asks for it (or goes on without). */
  askPhone?: boolean;
  /** create_supplier: nothing said about what's bought from them; the card asks (optional). */
  askSupplies?: boolean;
  /** edit_bill / cancel_bill: the bill as it is now, to open it and show what changes. */
  bill?: StepBill;
}

/** A bill as it was before Munshi changes it. */
export interface StepBill {
  id: string;
  number: string;
  total: number;
  items: StepLine[];
}

/** A supplier request's ways out: WhatsApp (their mobile) and, if they're on VoiceMunshi, the in-app chat. */
export interface StepShare {
  /** Supplier's 10-digit mobile, if saved. */
  phone?: string;
  onApp: boolean;
  /** This business's name, to sign the message. */
  from: string;
}

/**
 * The order request a supplier gets (WhatsApp or in-app chat), in the app's
 * language: the items asked for, a request for rate and delivery, the shop's name.
 */
export function supplierRequestText(
  step: Pick<WorkflowStep, "payload" | "share">,
  labels: { greeting: string; ask: string; reply: string; note: string }
): string {
  const lines = [labels.greeting, "", labels.ask];
  for (const item of step.payload.items ?? []) {
    lines.push(`• ${item.productName} — ${item.quantity}${item.unit ? ` ${item.unit}` : ""}${item.price != null ? ` @ ₹${item.price}` : ""}`);
  }
  const note = typeof step.payload.note === "string" ? step.payload.note.trim() : "";
  if (note) lines.push("", `${labels.note}: ${note}`);
  lines.push("", labels.reply);
  if (step.share?.from) lines.push(`— ${step.share.from}`);
  return lines.join("\n");
}

/** A message to a customer, ready to send: what Munshi wrote, signed with the shop's name. */
export function customerMessageText(step: Pick<WorkflowStep, "payload" | "share">): string {
  const text = typeof step.payload.message === "string" ? step.payload.message.trim() : "";
  return step.share?.from ? `${text}\n\n— ${step.share.from}` : text;
}

/** A bill Munshi talked about (items, totals, payments). */
export interface BillPreview {
  kind: "invoice";
  id: string;
  number: string;
  customerName: string;
  date: string;
  cancelled: boolean;
  edited: boolean;
  paymentStatus: "unpaid" | "partial" | "paid";
  total: number;
  paid: number;
  due: number;
  items: { name: string; quantity: number; unit: string; amount: number }[];
  moreItems: number;
  payments: { amount: number; method: string; paidAt: string; note?: string }[];
}

export interface AiChatMessage {
  _id: string;
  role: "user" | "assistant";
  content: string;
  language?: SupportedLanguageCode;
  proposedAction?: ProposedAction;
  steps?: WorkflowStep[];
  /** Answers the user can tap (Munshi asked a question). */
  quickReplies?: string[];
  /** Questions to ask next about this answer (suggestion chips). */
  followUps?: string[];
  /** Bills the answer talks about, in full, shown under it. */
  documents?: BillPreview[];
  /**
   * On a confirmed / skipped step only: Munshi's follow-up message, e.g. the
   * purchase that waited for its new item to be added.
   */
  next?: AiChatMessage;
  /** A photo / PDF the user gave Munshi with this message. */
  attachment?: MunshiFile | null;
  createdAt: string;
}

/** A photo or PDF for Munshi to read. */
export interface MunshiFile {
  url: string;
  name?: string;
  mime?: string;
  size?: number;
}

/** Do a step; `payload` carries the user's edits, `force` goes ahead after a stock/credit warning. */
export function confirmStep(messageId: string, stepId: string, body: { payload?: Record<string, unknown>; force?: boolean } = {}): Promise<AiChatMessage> {
  return apiFetch(`/ai-chat/messages/${messageId}/steps/${stepId}/confirm`, { method: "POST", body: JSON.stringify(body) });
}

/** A ready supplier request: save the supplier's mobile typed on the card (WhatsApp / in-app then go straight to them). */
export function addSupplierPhone(messageId: string, stepId: string, phone: string): Promise<AiChatMessage> {
  return apiFetch(`/ai-chat/messages/${messageId}/steps/${stepId}/supplier-phone`, { method: "POST", body: JSON.stringify({ phone }) });
}

export function dismissStep(messageId: string, stepId: string): Promise<AiChatMessage> {
  return apiFetch(`/ai-chat/messages/${messageId}/steps/${stepId}/dismiss`, { method: "POST" });
}

export interface SendMessageResult {
  userMessage: AiChatMessage;
  assistantMessage: AiChatMessage;
  /** The photo / PDF message saved before the words sent with it. */
  attachmentMessage?: AiChatMessage;
}

/** Words, or a photo / PDF (own upload, or `chatMessageId` = a file from one of the shop's chats) with optional words. */
export type SendInput = string | { content?: string; attachment?: MunshiFile; chatMessageId?: string };

export function listMessages(): Promise<AiChatMessage[]> {
  return apiFetch("/ai-chat/messages");
}

export function sendMessage(input: SendInput): Promise<SendMessageResult> {
  const body = typeof input === "string" ? { content: input } : { ...input, content: input.content ?? "" };
  return apiFetch("/ai-chat/messages", {
    method: "POST",
    // Munshi AI replies in the app's language.
    body: JSON.stringify({ ...body, language: currentLanguage() }),
  });
}

/** Upload a photo / PDF for Munshi (then send it with `sendMessage({ attachment })`). */
export function uploadMunshiFile(file: Blob, name: string): Promise<MunshiFile> {
  const form = new FormData();
  form.append("file", file, name);
  return apiUpload<MunshiFile>("/ai-chat/upload", form);
}

export function confirmAction(messageId: string): Promise<AiChatMessage> {
  return apiFetch(`/ai-chat/messages/${messageId}/confirm`, { method: "POST" });
}

export function dismissAction(messageId: string): Promise<AiChatMessage> {
  return apiFetch(`/ai-chat/messages/${messageId}/dismiss`, { method: "POST" });
}

/** AI search: a quick question about the business, answered by Munshi AI (not saved to the chat). */
export function askBusinessQuestion(question: string): Promise<{ answer: string }> {
  return apiFetch("/ai-chat/ask", { method: "POST", body: JSON.stringify({ question, language: currentLanguage() }) });
}

/** Steps on this message still waiting for the owner (cards replaced by a later list don't count). */
export function waitingSteps(message: AiChatMessage | null | undefined): number {
  return message?.role === "assistant" ? (message.steps ?? []).filter((s) => s.status === "pending" && !s.replaced).length : 0;
}
