import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { Check, LogOut, Package, ReceiptText, Truck, UserMinus, UsersRound } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { SearchInput } from "../../components/ui/SearchInput";
import { Field, ModalShell, inputClass } from "../../components/page/kit";
import { ChatAvatar } from "../../components/chat/ConversationList";
import { putTeamChat } from "../../components/team-chat/TeamChatLive";
import { useAuthStore } from "../../lib/auth-store";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import { listInvoices } from "../../lib/invoices-api";
import { listPurchases } from "../../lib/purchases-api";
import { listProducts } from "../../lib/products-api";
import {
  createTeamGroup,
  leaveTeamGroup,
  listTeamContacts,
  startDirectChat,
  teamChatKeys,
  updateTeamGroup,
  type TeamCardType,
  type TeamChat,
  type TeamPerson,
} from "../../lib/team-chat-api";
import { mayOpen } from "./TeamChatPage";

function personLine(p: Pick<TeamPerson, "designation" | "roleName" | "department" | "role">, t: (k: string) => string) {
  const role = p.designation ?? p.roleName ?? (p.role === "OWNER" ? t("teamChat.owner") : p.role === "MANAGER" ? t("teamChat.manager") : null);
  return [role, p.department].filter(Boolean).join(" · ");
}

function PersonRow({ person, selected, onClick }: { person: TeamPerson; selected?: boolean; onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className={clsx("flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-start outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40", selected && "bg-primary-container/60")}
      >
        <ChatAvatar name={person.name} online={person.online} size={40} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-text">{person.name}</span>
          <span className="block truncate text-xs text-text-muted">{personLine(person, t) || " "}</span>
        </span>
        {selected !== undefined ? (
          <span className={clsx("flex h-6 w-6 items-center justify-center rounded-full border-2", selected ? "border-primary bg-primary text-white" : "border-border")}>
            {selected ? <Check size={14} aria-hidden="true" /> : null}
          </span>
        ) : null}
      </button>
    </li>
  );
}

/** Start a one-to-one chat, or (with the role's "make groups" right) a group. */
export function NewTeamChatDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const canGroup = mayOpen(user, "teamchat", "edit");
  const [mode, setMode] = useState<"direct" | "group">("direct");
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const contacts = useQuery({ queryKey: teamChatKeys.contacts, queryFn: listTeamContacts, enabled: open });
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (contacts.data ?? []).filter((p) => !q || `${p.name} ${p.designation ?? ""} ${p.department ?? ""} ${p.roleName ?? ""}`.toLowerCase().includes(q));
  }, [contacts.data, query]);

  const reset = () => {
    setMode("direct");
    setQuery("");
    setName("");
    setPicked([]);
    onClose();
  };
  const opened = (chat: TeamChat) => {
    putTeamChat(qc, chat);
    void qc.invalidateQueries({ queryKey: teamChatKeys.list });
    reset();
    navigate(`/app/team-chat/${chat._id}`);
  };
  const direct = useMutation({ mutationFn: startDirectChat, onSuccess: opened, onError: (err) => showError(errorMessage(err, t)) });
  const group = useMutation({ mutationFn: () => createTeamGroup(name.trim(), picked), onSuccess: opened, onError: (err) => showError(errorMessage(err, t)) });

  return (
    <ModalShell
      open={open}
      onClose={reset}
      title={mode === "group" ? t("teamChat.newGroup") : t("teamChat.new")}
      subtitle={t("teamChat.newSub")}
      closeLabel={t("common.close")}
      footer={
        mode === "group" ? (
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setMode("direct")}>
              {t("common.back")}
            </Button>
            <Button disabled={!name.trim() || !picked.length} isLoading={group.isPending} onClick={() => group.mutate()}>
              {t("teamChat.createGroup", { count: picked.length })}
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-3">
        {mode === "direct" && canGroup ? (
          <button
            type="button"
            onClick={() => setMode("group")}
            className="flex w-full items-center gap-3 rounded-xl border border-dashed border-primary/50 px-3 py-3 text-start text-primary hover:bg-primary-container/40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-container">
              <UsersRound size={20} aria-hidden="true" />
            </span>
            <span>
              <span className="block font-semibold">{t("teamChat.newGroup")}</span>
              <span className="block text-xs text-text-muted">{t("teamChat.newGroupHint")}</span>
            </span>
          </button>
        ) : null}
        {mode === "group" ? (
          <Field label={t("teamChat.groupName")} htmlFor="tg-name">
            <input id="tg-name" className={inputClass} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={t("teamChat.groupNamePlaceholder")} />
          </Field>
        ) : null}
        <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("teamChat.searchPeople")} aria-label={t("teamChat.searchPeople")} className="w-full" />
        {contacts.isLoading ? <p className="py-6 text-center text-sm text-text-muted">{t("common.loading")}</p> : null}
        {!contacts.isLoading && !(contacts.data ?? []).length ? <p className="rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-text-muted">{t("teamChat.noPeople")}</p> : null}
        <ul className="max-h-[50vh] space-y-0.5 overflow-y-auto">
          {visible.map((p) => (
            <PersonRow
              key={p.userId}
              person={p}
              selected={mode === "group" ? picked.includes(p.userId) : undefined}
              onClick={() => (mode === "group" ? setPicked((s) => (s.includes(p.userId) ? s.filter((x) => x !== p.userId) : [...s, p.userId])) : direct.mutate(p.userId))}
            />
          ))}
        </ul>
      </div>
    </ModalShell>
  );
}

/** Group members: the admin renames, adds and removes; anyone can leave. */
export function GroupInfoDialog({ open, chat, onClose, onChanged }: { open: boolean; chat: TeamChat; onClose: () => void; onChanged: (c: TeamChat) => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const admin = chat.isAdmin || user?.role === "OWNER" || user?.role === "MANAGER";
  const [name, setName] = useState(chat.name);
  const [adding, setAdding] = useState(false);
  const contacts = useQuery({ queryKey: teamChatKeys.contacts, queryFn: listTeamContacts, enabled: open && adding });
  const inGroup = new Set(chat.members.map((m) => m.userId));
  const update = useMutation({
    mutationFn: (input: { name?: string; add?: string[]; remove?: string[] }) => updateTeamGroup(chat._id, input),
    onSuccess: (next) => {
      onChanged(next);
      showSuccess(t("teamChat.groupSaved"));
    },
    onError: (err) => showError(errorMessage(err, t)),
  });
  const leave = useMutation({
    mutationFn: () => leaveTeamGroup(chat._id),
    onSuccess: () => {
      qc.setQueryData<TeamChat[]>(teamChatKeys.list, (old) => old?.filter((c) => c._id !== chat._id));
      onClose();
      navigate("/app/team-chat", { replace: true });
    },
    onError: (err) => showError(errorMessage(err, t)),
  });

  return (
    <ModalShell open={open} onClose={onClose} title={chat.name} subtitle={t("teamChat.membersCount", { count: chat.members.length })} closeLabel={t("common.close")}>
      <div className="space-y-4">
        {admin ? (
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Field label={t("teamChat.groupName")} htmlFor="gi-name">
                <input id="gi-name" className={inputClass} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
              </Field>
            </div>
            <Button variant="secondary" disabled={!name.trim() || name.trim() === chat.name} isLoading={update.isPending} onClick={() => update.mutate({ name: name.trim() })}>
              {t("common.save")}
            </Button>
          </div>
        ) : null}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <p className="text-sm font-semibold text-text">{t("teamChat.members")}</p>
            {admin ? (
              <button type="button" onClick={() => setAdding((v) => !v)} className="text-sm font-semibold text-primary">
                {adding ? t("common.done") : t("teamChat.addPeople")}
              </button>
            ) : null}
          </div>
          {adding ? (
            <ul className="mb-3 max-h-56 space-y-0.5 overflow-y-auto rounded-xl border border-border p-1">
              {(contacts.data ?? []).filter((p) => !inGroup.has(p.userId)).map((p) => (
                <PersonRow key={p.userId} person={p} onClick={() => update.mutate({ add: [p.userId] })} />
              ))}
              {contacts.data && !contacts.data.some((p) => !inGroup.has(p.userId)) ? <li className="px-3 py-4 text-center text-sm text-text-muted">{t("teamChat.everyoneIn")}</li> : null}
            </ul>
          ) : null}
          <ul className="space-y-0.5">
            {chat.members.map((m) => (
              <li key={m.userId} className="flex items-center gap-3 rounded-xl px-2 py-2">
                <ChatAvatar name={m.name} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-text">
                    {m.userId === user?.userId ? t("teamChat.you") : m.name}
                    {!m.active ? <span className="ms-1 text-xs font-normal text-text-muted">({t("teamChat.inactive")})</span> : null}
                  </span>
                  <span className="block truncate text-xs text-text-muted">{m.designation ?? " "}</span>
                </span>
                {m.admin ? <span className="rounded-md bg-primary-container px-1.5 py-0.5 text-[0.6875rem] font-semibold text-primary">{t("teamChat.admin")}</span> : null}
                {admin && m.userId !== user?.userId ? (
                  <button type="button" onClick={() => update.mutate({ remove: [m.userId] })} aria-label={t("teamChat.remove", { name: m.name })} className="flex h-9 w-9 items-center justify-center rounded-full text-text-muted hover:bg-danger/10 hover:text-danger">
                    <UserMinus size={16} aria-hidden="true" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
        <Button variant="ghost" className="text-danger" isLoading={leave.isPending} onClick={() => leave.mutate()}>
          <LogOut size={16} aria-hidden="true" />
          {t("teamChat.leave")}
        </Button>
      </div>
    </ModalShell>
  );
}

const money = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const partyName = (p: unknown) => (p && typeof p === "object" && "name" in p ? String((p as { name: string }).name) : "");

/** Share a bill, purchase or item into the chat (only kinds this person's role can open). */
export function ShareRecordDialog({ open, onClose, onShare }: { open: boolean; onClose: () => void; onShare: (card: { type: TeamCardType; refId: string }) => void }) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const kinds = (
    [
      ["bill", "sales", ReceiptText],
      ["purchase", "purchases", Truck],
      ["product", "products", Package],
    ] as const
  ).filter(([, module]) => mayOpen(user, module));
  const [kind, setKind] = useState<TeamCardType>(kinds[0]?.[0] ?? "bill");
  const [query, setQuery] = useState("");
  const bills = useQuery({ queryKey: ["invoices"], queryFn: listInvoices, enabled: open && kind === "bill" });
  const purchases = useQuery({ queryKey: ["purchases"], queryFn: listPurchases, enabled: open && kind === "purchase" });
  const products = useQuery({ queryKey: ["products"], queryFn: () => listProducts(), enabled: open && kind === "product" });
  const q = query.trim().toLowerCase();
  const rows =
    kind === "bill"
      ? (bills.data ?? []).map((b) => ({ id: b._id, title: b.invoiceNumber, sub: partyName(b.customerId), right: money(b.totalAmount) }))
      : kind === "purchase"
        ? (purchases.data ?? []).map((p) => ({ id: p._id, title: p.purchaseNumber, sub: partyName(p.supplierId), right: money(p.totalAmount) }))
        : (products.data ?? []).map((p) => ({ id: p._id, title: p.name, sub: p.sku ?? "", right: money(p.retailPrice) }));
  const visible = rows.filter((r) => !q || `${r.title} ${r.sub}`.toLowerCase().includes(q)).slice(0, 60);
  const loading = (kind === "bill" && bills.isLoading) || (kind === "purchase" && purchases.isLoading) || (kind === "product" && products.isLoading);

  return (
    <ModalShell open={open} onClose={onClose} title={t("teamChat.share")} subtitle={t("teamChat.shareSub")} closeLabel={t("common.close")}>
      {!kinds.length ? (
        <p className="rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-text-muted">{t("teamChat.shareNothing")}</p>
      ) : (
        <div className="space-y-3">
          <div role="tablist" className="flex gap-1.5">
            {kinds.map(([key, , Icon]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={kind === key}
                onClick={() => {
                  setKind(key);
                  setQuery("");
                }}
                className={clsx("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold", kind === key ? "bg-primary-container text-primary" : "bg-surface-muted text-text-muted hover:text-text")}
              >
                <Icon size={15} aria-hidden="true" />
                {t(`teamChat.card.${key}`)}
              </button>
            ))}
          </div>
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("teamChat.shareSearch")} aria-label={t("teamChat.shareSearch")} className="w-full" />
          {loading ? <p className="py-6 text-center text-sm text-text-muted">{t("common.loading")}</p> : null}
          {!loading && !visible.length ? <p className="py-6 text-center text-sm text-text-muted">{t("chat.noMatch")}</p> : null}
          <ul className="max-h-[50vh] divide-y divide-border overflow-y-auto">
            {visible.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => {
                    onShare({ type: kind, refId: r.id });
                    onClose();
                  }}
                  className="flex w-full items-center gap-3 px-2 py-2.5 text-start hover:bg-surface-muted"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-text">{r.title}</span>
                    {r.sub ? <span className="block truncate text-xs text-text-muted">{r.sub}</span> : null}
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-text">{r.right}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ModalShell>
  );
}
