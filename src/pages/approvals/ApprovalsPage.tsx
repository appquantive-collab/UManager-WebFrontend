import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { ArrowUpRight, Check, ClipboardCheck, CornerRightUp, Inbox, Plus, Send, Undo2, X } from "lucide-react";
import { Tabs } from "../../components/ui/Tabs";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Field, ModalShell, StatusPill, inputClass, type Tone } from "../../components/page/kit";
import { useAuthStore } from "../../lib/auth-store";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import {
  APPROVAL_KINDS,
  allows,
  approvalPeople,
  approvalSummary,
  cancelApproval,
  decideApproval,
  getApproval,
  listApprovals,
  sendApproval,
  type Approval,
  type ApprovalBox,
  type ApprovalKind,
  type ApprovalStatus,
} from "../../lib/org-api";

const STATUS_TONE: Record<ApprovalStatus, Tone> = { pending: "warning", approved: "success", rejected: "danger", cancelled: "neutral" };
const rupees = (n?: number) => (typeof n === "number" ? `₹${n.toLocaleString("en-IN")}` : "");

/** Requests sent up for a yes: what's waiting on me, what I sent, what I answered (and, for the owner, everything). */
export function ApprovalsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const role = useAuthStore((s) => s.user?.role);
  const access = useAuthStore((s) => s.user?.access);
  const seesAll = role === "OWNER" || role === "SUPER_ADMIN" || role === "MANAGER" || allows(access, "team");
  const summary = useQuery({ queryKey: ["approvals", "summary"], queryFn: approvalSummary, refetchInterval: 60_000 });
  const boxes: { key: ApprovalBox; label: string }[] = [
    { key: "inbox", label: summary.data?.inbox ? `${t("approvals.box.inbox")} (${summary.data.inbox})` : t("approvals.box.inbox") },
    { key: "sent", label: t("approvals.box.sent") },
    { key: "done", label: t("approvals.box.done") },
    ...(seesAll ? [{ key: "all" as const, label: t("approvals.box.all") }] : []),
  ];
  const box = (boxes.find((b) => b.key === params.get("box"))?.key ?? "inbox") as ApprovalBox;
  const list = useQuery({ queryKey: ["approvals", box], queryFn: () => listApprovals(box) });
  const [creating, setCreating] = useState(false);
  const openId = params.get("id");
  const [opened, setOpened] = useState<Approval | null>(null);

  // A notification link (?id=…) opens that request.
  const linked = useQuery({ queryKey: ["approvals", "one", openId], queryFn: () => getApproval(openId!), enabled: Boolean(openId) });
  useEffect(() => {
    if (linked.data) setOpened(linked.data);
  }, [linked.data]);

  const setBox = (key: string) => setParams({ box: key }, { replace: true });
  const rows = list.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="max-w-xl text-sm text-text-muted">{t("approvals.intro")}</p>
          {summary.data?.defaultApprover ? <p className="mt-1 text-xs text-text-muted">{t("approvals.goesTo", { name: summary.data.defaultApprover.name })}</p> : null}
        </div>
        {summary.data?.defaultApprover || !summary.isSuccess ? (
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
            {t("approvals.new")}
          </Button>
        ) : null}
      </div>
      <Tabs tabs={boxes} active={box} onChange={setBox} />
      {list.isLoading ? (
        <p className="p-6 text-sm text-text-muted">{t("common.loading")}</p>
      ) : rows.length === 0 ? (
        <EmptyState icon={box === "inbox" ? Inbox : ClipboardCheck} title={t(`approvals.empty.${box}`)} description={t("approvals.emptyBody")} />
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r._id}>
              <button
                type="button"
                onClick={() => setOpened(r)}
                className="flex w-full items-center gap-4 rounded-2xl bg-surface p-4 text-start shadow-elevation-1 outline-none transition-shadow hover:shadow-elevation-2 focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-text-muted">{r.number}</span>
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-text-muted">{t(`approvals.kind.${r.kind}`)}</span>
                    <StatusPill tone={STATUS_TONE[r.status]}>{t(`approvals.status.${r.status}`)}</StatusPill>
                  </div>
                  <p className="mt-1 truncate font-semibold text-text">{r.title}</p>
                  <p className="mt-0.5 text-xs text-text-muted">
                    {t("approvals.fromTo", { from: r.createdBy.name, to: r.assignedTo?.name ?? r.history[r.history.length - 1]?.by.name ?? "—" })} · {new Date(r.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
                {typeof r.amount === "number" ? <span className="shrink-0 text-sm font-bold tabular-nums text-text">{rupees(r.amount)}</span> : null}
                <ArrowUpRight size={16} className="shrink-0 text-text-muted" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {creating ? <NewRequestModal onClose={() => setCreating(false)} /> : null}
      {opened ? (
        <RequestModal
          request={opened}
          onClose={() => {
            setOpened(null);
            if (openId) setParams({ box }, { replace: true });
          }}
        />
      ) : null}
    </div>
  );
}

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ["approvals"] });
    void qc.invalidateQueries({ queryKey: ["notifications"] });
  };
}

function NewRequestModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const refresh = useRefresh();
  const people = useQuery({ queryKey: ["approvals", "people"], queryFn: approvalPeople });
  const summary = useQuery({ queryKey: ["approvals", "summary"], queryFn: approvalSummary });
  const [kind, setKind] = useState<ApprovalKind>("purchase");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [to, setTo] = useState("");
  const send = useMutation({
    mutationFn: () =>
      sendApproval({
        kind,
        title: title.trim(),
        details: details.trim() || undefined,
        amount: amount ? Number(amount) : undefined,
        reference: reference.trim() || undefined,
        to: to || undefined,
      }),
    onSuccess: (r) => {
      refresh();
      showSuccess(t("approvals.sent", { name: r.assignedTo?.name ?? "" }));
      onClose();
    },
    onError: (err) => showError(errorMessage(err, t)),
  });
  return (
    <ModalShell
      open
      onClose={onClose}
      title={t("approvals.new")}
      subtitle={t("approvals.newSub")}
      closeLabel={t("common.close")}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button disabled={title.trim().length < 2} isLoading={send.isPending} onClick={() => send.mutate()}>
            <Send size={15} aria-hidden="true" />
            {t("approvals.send")}
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("approvals.fields.kind")} htmlFor="a-kind">
          <select id="a-kind" className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as ApprovalKind)}>
            {APPROVAL_KINDS.map((k) => (
              <option key={k} value={k}>
                {t(`approvals.kind.${k}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("approvals.fields.amount")} htmlFor="a-amount">
          <input id="a-amount" className={inputClass} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="₹" />
        </Field>
        <div className="sm:col-span-2">
          <Field label={t("approvals.fields.title")} htmlFor="a-title">
            <input id="a-title" className={inputClass} value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} placeholder={t("approvals.titlePlaceholder")} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label={t("approvals.fields.details")} htmlFor="a-details">
            <textarea id="a-details" rows={3} className={clsx(inputClass, "h-auto py-2")} value={details} maxLength={2000} onChange={(e) => setDetails(e.target.value)} />
          </Field>
        </div>
        <Field label={t("approvals.fields.reference")} htmlFor="a-ref">
          <input id="a-ref" className={inputClass} value={reference} maxLength={60} onChange={(e) => setReference(e.target.value)} placeholder="PO-0012" />
        </Field>
        <Field label={t("approvals.fields.to")} htmlFor="a-to">
          <select id="a-to" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">{summary.data?.defaultApprover ? t("approvals.defaultTo", { name: summary.data.defaultApprover.name }) : t("approvals.pickSomeone")}</option>
            {(people.data ?? []).map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
                {p.title ? ` — ${p.title}` : ""}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </ModalShell>
  );
}

function RequestModal({ request, onClose }: { request: Approval; onClose: () => void }) {
  const { t } = useTranslation();
  const refresh = useRefresh();
  const me = useAuthStore((s) => s.user);
  const owner = me?.role === "OWNER" || me?.role === "SUPER_ADMIN";
  const people = useQuery({ queryKey: ["approvals", "people"], queryFn: approvalPeople });
  const summary = useQuery({ queryKey: ["approvals", "summary"], queryFn: approvalSummary });
  const [doc, setDoc] = useState(request);
  const [note, setNote] = useState("");
  const [to, setTo] = useState("");
  const pending = doc.status === "pending";
  const mine = doc.assignedTo?.userId === me?.userId;
  const canAnswer = pending && (mine || owner);
  const canTakeBack = pending && doc.createdBy.userId === me?.userId;
  const limit = summary.data?.approvalLimit;
  const overLimit = !owner && typeof doc.amount === "number" && limit !== null && limit !== undefined && doc.amount > limit;

  const act = useMutation({
    mutationFn: (action: "approve" | "forward" | "reject" | "cancel") =>
      action === "cancel" ? cancelApproval(doc._id) : decideApproval(doc._id, { action, note: note.trim() || undefined, to: action === "forward" ? to || undefined : undefined }),
    onSuccess: (next, action) => {
      setDoc(next);
      setNote("");
      refresh();
      showSuccess(t(`approvals.done.${action}`, { name: next.assignedTo?.name ?? "" }));
    },
    onError: (err) => showError(errorMessage(err, t)),
  });

  const steps = useMemo(() => doc.history, [doc.history]);
  return (
    <ModalShell
      open
      onClose={onClose}
      title={doc.title}
      subtitle={`${doc.number} · ${t(`approvals.kind.${doc.kind}`)}`}
      closeLabel={t("common.close")}
      footer={
        canAnswer || canTakeBack ? (
          <div className="space-y-3">
            {canAnswer ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input aria-label={t("approvals.fields.note")} className={inputClass} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder={t("approvals.notePlaceholder")} />
                  <select aria-label={t("approvals.fields.forwardTo")} className={inputClass} value={to} onChange={(e) => setTo(e.target.value)}>
                    <option value="">{t("approvals.forwardDefault")}</option>
                    {(people.data ?? [])
                      .filter((p) => p._id !== doc.createdBy.userId)
                      .map((p) => (
                        <option key={p._id} value={p._id}>
                          {t("approvals.forwardToName", { name: p.name })}
                          {p.title ? ` — ${p.title}` : ""}
                        </option>
                      ))}
                  </select>
                </div>
                {overLimit ? <p className="text-xs font-medium text-warning">{t("approvals.overLimit", { limit: rupees(limit ?? 0) })}</p> : null}
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="ghost" className="text-danger" isLoading={act.isPending && act.variables === "reject"} onClick={() => act.mutate("reject")}>
                    <X size={15} aria-hidden="true" />
                    {t("approvals.reject")}
                  </Button>
                  <Button variant="secondary" isLoading={act.isPending && act.variables === "forward"} onClick={() => act.mutate("forward")}>
                    <CornerRightUp size={15} aria-hidden="true" />
                    {t("approvals.forward")}
                  </Button>
                  <Button disabled={overLimit} isLoading={act.isPending && act.variables === "approve"} onClick={() => act.mutate("approve")}>
                    <Check size={15} aria-hidden="true" />
                    {t("approvals.approve")}
                  </Button>
                </div>
              </>
            ) : null}
            {canTakeBack && !canAnswer ? (
              <div className="flex justify-end">
                <Button variant="ghost" isLoading={act.isPending} onClick={() => act.mutate("cancel")}>
                  <Undo2 size={15} aria-hidden="true" />
                  {t("approvals.takeBack")}
                </Button>
              </div>
            ) : null}
          </div>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <StatusPill tone={STATUS_TONE[doc.status]}>{t(`approvals.status.${doc.status}`)}</StatusPill>
          {typeof doc.amount === "number" ? <span className="text-lg font-bold tabular-nums text-text">{rupees(doc.amount)}</span> : null}
          {doc.reference ? <span className="text-sm text-text-muted">{t("approvals.refName", { ref: doc.reference })}</span> : null}
        </div>
        {doc.details ? <p className="whitespace-pre-wrap rounded-xl bg-surface-muted p-3 text-sm text-text">{doc.details}</p> : null}
        {pending && doc.assignedTo ? <p className="text-sm font-medium text-text">{t("approvals.waitingOn", { name: doc.assignedTo.name })}</p> : null}
        <ol className="relative space-y-4 border-s border-border ps-5">
          {steps.map((h, i) => (
            <li key={i} className="relative">
              <span
                className={clsx(
                  "absolute -start-[27px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-surface",
                  h.action === "approved" ? "bg-success" : h.action === "rejected" ? "bg-danger" : h.action === "cancelled" ? "bg-text-muted" : "bg-primary"
                )}
                aria-hidden="true"
              />
              <p className="text-sm text-text">
                {t(`approvals.event.${h.action}`, { by: h.by.name, to: h.to?.name ?? "" })}
              </p>
              {h.note ? <p className="mt-0.5 text-sm italic text-text-muted">“{h.note}”</p> : null}
              <p className="text-xs text-text-muted">{new Date(h.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
            </li>
          ))}
        </ol>
      </div>
    </ModalShell>
  );
}
