import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link, NavLink, useNavigate, useParams } from "react-router-dom";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  FileText,
  Info,
  Package,
  Paperclip,
  ReceiptText,
  Reply,
  SendHorizontal,
  Share2,
  Sparkles,
  Trash2,
  Truck,
  UsersRound,
  X,
  MessageCirclePlus,
} from "lucide-react";
import { SearchInput } from "../../components/ui/SearchInput";
import { ChatAvatar } from "../../components/chat/ConversationList";
import { dayLabel, fileSize, listTime, sameDay, timeOf } from "../../components/chat/chat-format";
import { putTeamChat, sendTeamTyping, upsertTeamMessage, useTeamLive } from "../../components/team-chat/TeamChatLive";
import { GroupInfoDialog, NewTeamChatDialog, ShareRecordDialog } from "./TeamChatDialogs";
import { useAuthStore, type AuthUser } from "../../lib/auth-store";
import { allows, type Module } from "../../lib/org-api";
import { errorMessage } from "../../lib/api-errors";
import { showError } from "../../lib/toast";
import {
  deleteTeamMessage,
  getTeamChat,
  listTeamChats,
  listTeamMessages,
  markTeamRead,
  munshiCanRead,
  sendTeamMessage,
  teamChatKeys,
  teamPreview,
  uploadTeamFile,
  type TeamCard,
  type TeamChat,
  type TeamMessage,
  type TeamSendInput,
} from "../../lib/team-chat-api";

/** Owner / managers can open everything; role logins what their role allows. */
export function mayOpen(user: AuthUser | null, module: Module, action: "view" | "create" | "edit" | "delete" = "view"): boolean {
  if (!user) return false;
  if (user.role === "OWNER" || user.role === "SUPER_ADMIN" || user.role === "MANAGER") return true;
  return allows(user.access, module, action);
}

/**
 * Team chat: the business's own people (owner, managers, staff with a login).
 * Phones: the list, or one chat full-screen. Computers: list left, chat right.
 */
export function TeamChatPage() {
  const { t } = useTranslation();
  const { chatId } = useParams();
  const [newOpen, setNewOpen] = useState(false);
  const chats = useQuery({ queryKey: teamChatKeys.list, queryFn: listTeamChats, refetchInterval: 60_000 });

  return (
    <div className="flex h-full min-h-0 overflow-hidden bg-surface lg:rounded-2xl lg:border lg:border-border lg:shadow-card">
      <aside className={clsx("min-h-0 w-full flex-col border-border lg:flex lg:w-[24rem] lg:shrink-0 lg:border-e", chatId ? "hidden" : "flex")}>
        <TeamChatList chats={chats.data ?? []} loading={chats.isLoading} activeId={chatId ?? null} onNew={() => setNewOpen(true)} />
      </aside>
      <section className={clsx("min-h-0 min-w-0 flex-1", chatId ? "flex flex-col" : "hidden lg:flex lg:flex-col")}>
        {chatId ? (
          <TeamThread key={chatId} chatId={chatId} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center bg-[#f6f0ea] p-10 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface text-primary shadow-card">
              <UsersRound size={30} aria-hidden="true" />
            </span>
            <p className="mt-4 text-lg font-bold text-text">{t("teamChat.pickTitle")}</p>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-text-muted">{t("teamChat.pickBody")}</p>
          </div>
        )}
      </section>
      <NewTeamChatDialog open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}

function TeamChatList({ chats, loading, activeId, onNew }: { chats: TeamChat[]; loading: boolean; activeId: string | null; onNew: () => void }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "groups">("all");
  const typing = useTeamLive((s) => s.typing);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chats.filter((c) => {
      if (filter === "unread" && !c.unread) return false;
      if (filter === "groups" && c.kind !== "group") return false;
      return !q || `${c.name} ${c.subtitle ?? ""} ${c.lastMessage?.text ?? ""}`.toLowerCase().includes(q);
    });
  }, [chats, query, filter]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 space-y-3 px-4 pb-3 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-text">{t("teamChat.title")}</h1>
            <p className="truncate text-xs text-text-muted">{t("teamChat.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={onNew}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-brand-gradient px-3.5 text-sm font-semibold text-white shadow-brand outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <MessageCirclePlus size={18} aria-hidden="true" />
            {t("teamChat.new")}
          </button>
        </div>
        <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("teamChat.search")} aria-label={t("teamChat.search")} className="w-full" />
        <div role="group" aria-label={t("chat.filterLabel")} className="flex gap-1.5">
          {(["all", "unread", "groups"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={clsx(
                "h-8 rounded-full px-3 text-[0.8125rem] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                filter === key ? "bg-primary-container text-primary" : "bg-surface-muted text-text-muted hover:text-text"
              )}
            >
              {t(`teamChat.filter.${key}`)}
            </button>
          ))}
        </div>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto pb-4" aria-busy={loading}>
        {loading && !chats.length
          ? Array.from({ length: 5 }, (_, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3">
                <span className="h-12 w-12 animate-pulse rounded-full bg-surface-variant" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3.5 w-1/2 animate-pulse rounded bg-surface-variant" />
                  <span className="block h-3 w-3/4 animate-pulse rounded bg-surface-variant" />
                </span>
              </li>
            ))
          : null}
        {!loading && !chats.length ? (
          <li className="flex flex-col items-center px-8 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-container text-primary">
              <UsersRound size={26} aria-hidden="true" />
            </span>
            <p className="mt-4 text-base font-bold text-text">{t("teamChat.emptyTitle")}</p>
            <p className="mt-1 text-sm leading-relaxed text-text-muted">{t("teamChat.emptyBody")}</p>
            <button type="button" onClick={onNew} className="mt-4 rounded-xl bg-brand-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-brand">
              {t("teamChat.new")}
            </button>
          </li>
        ) : null}
        {!loading && chats.length > 0 && !visible.length ? <li className="px-4 py-10 text-center text-sm text-text-muted">{t("chat.noMatch")}</li> : null}
        {visible.map((c) => {
          const typers = Object.entries(typing[c._id] ?? {}).filter(([, until]) => until > Date.now());
          const last = c.lastMessage;
          return (
            <li key={c._id}>
              <NavLink
                to={`/app/team-chat/${c._id}`}
                className={clsx(
                  "flex items-center gap-3 px-4 py-3 outline-none transition-colors focus-visible:bg-surface-muted",
                  c._id === activeId ? "bg-primary-container/60" : "hover:bg-surface-muted"
                )}
              >
                {c.kind === "group" ? (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
                    <UsersRound size={22} aria-hidden="true" />
                  </span>
                ) : (
                  <ChatAvatar name={c.name} online={c.other?.online} />
                )}
                <span className="min-w-0 flex-1 border-b border-border/60 pb-3 pt-0.5">
                  <span className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold text-text">{c.name}</span>
                    {last ? <span className={clsx("shrink-0 text-xs", c.unread ? "font-semibold text-primary" : "text-text-muted")}>{listTime(last.createdAt)}</span> : null}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5">
                    {typers.length ? (
                      <span className="truncate text-sm font-semibold text-success">{t("chat.typing")}</span>
                    ) : (
                      <>
                        {last?.mine ? (last.seen ? <CheckCheck size={15} className="shrink-0 text-sky-500" aria-label={t("teamChat.seen")} /> : <Check size={15} className="shrink-0 text-text-muted" aria-hidden="true" />) : null}
                        <span className="min-w-0 flex-1 truncate text-sm text-text-muted">
                          {last ? (c.kind === "group" && !last.mine && last.kind !== "system" ? `${last.senderName.split(" ")[0]}: ` : "") + last.text : c.kind === "group" ? t("teamChat.membersCount", { count: c.members.length }) : c.subtitle ?? t("chat.noMessagesYet")}
                        </span>
                      </>
                    )}
                    {c.unread > 0 ? (
                      <span className="ms-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[0.6875rem] font-bold text-on-primary" aria-label={t("chat.unreadCount", { count: c.unread })}>
                        {c.unread > 99 ? "99+" : c.unread}
                      </span>
                    ) : null}
                  </span>
                </span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const FILE_ACCEPT = "image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt";

function TeamThread({ chatId }: { chatId: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const myId = user?.userId ?? "";
  const [text, setText] = useState("");
  const [reply, setReply] = useState<TeamMessage | null>(null);
  const [uploading, setUploading] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const typing = useTeamLive((s) => s.typing[chatId]);

  const chat = useQuery({
    queryKey: teamChatKeys.one(chatId),
    queryFn: () => getTeamChat(chatId),
    initialData: () => qc.getQueryData<TeamChat[]>(teamChatKeys.list)?.find((c) => c._id === chatId),
    retry: false,
  });
  const messages = useQuery({ queryKey: teamChatKeys.messages(chatId), queryFn: () => listTeamMessages(chatId), retry: false });
  const older = useInfiniteQuery({
    queryKey: [...teamChatKeys.messages(chatId), "older"],
    queryFn: ({ pageParam }) => listTeamMessages(chatId, pageParam),
    initialPageParam: "",
    getNextPageParam: (last) => (last.hasMore ? last.messages[0]?.createdAt : undefined),
    enabled: false,
  });
  const list = useMemo(() => {
    const earlier = (older.data?.pages ?? []).slice().reverse().flatMap((p) => p.messages);
    const seen = new Set<string>();
    return [...earlier, ...(messages.data?.messages ?? [])].filter((m) => (seen.has(m._id) ? false : (seen.add(m._id), true)));
  }, [older.data, messages.data]);

  // This chat is open: it counts as read, and live messages land here.
  useEffect(() => {
    useTeamLive.setState({ activeChatId: chatId });
    void markTeamRead(chatId)
      .then(() => {
        qc.setQueryData<TeamChat[]>(teamChatKeys.list, (old) => old?.map((c) => (c._id === chatId ? { ...c, unread: 0 } : c)));
        void qc.invalidateQueries({ queryKey: teamChatKeys.unread });
      })
      .catch(() => undefined);
    return () => useTeamLive.setState({ activeChatId: null });
  }, [chatId, qc]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [list.length]);

  const send = useMutation({
    mutationFn: (input: TeamSendInput) => sendTeamMessage(chatId, { ...input, clientId: input.clientId ?? crypto.randomUUID() }),
    onSuccess: (msg) => {
      upsertTeamMessage(qc, msg);
      void qc.invalidateQueries({ queryKey: teamChatKeys.list });
    },
    onError: (err) => showError(errorMessage(err, t)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteTeamMessage(id),
    onSuccess: (msg) => upsertTeamMessage(qc, msg),
    onError: (err) => showError(errorMessage(err, t)),
  });

  const sendText = () => {
    const words = text.trim();
    if (!words) return;
    send.mutate({ kind: "text", text: words, replyToId: reply?._id });
    setText("");
    setReply(null);
    sendTeamTyping(chatId, false);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendText();
    }
  };
  const sendFile = async (file: File) => {
    if (file.size > 16 * 1024 * 1024) return showError(t("teamChat.fileTooBig"));
    setUploading(true);
    try {
      const uploaded = await uploadTeamFile(file, file.name);
      send.mutate({ kind: file.type.startsWith("image/") ? "image" : "file", attachment: uploaded, text: text.trim() || undefined, replyToId: reply?._id });
      setText("");
      setReply(null);
    } catch (err) {
      showError(errorMessage(err, t));
    } finally {
      setUploading(false);
    }
  };

  const c = chat.data;
  if (chat.isError || messages.isError)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
        <p className="text-base font-semibold text-text">{t("teamChat.notFound")}</p>
        <Link to="/app/team-chat" className="text-sm font-semibold text-primary">
          {t("teamChat.backToList")}
        </Link>
      </div>
    );
  const typers = Object.entries(typing ?? {})
    .filter(([, until]) => until > Date.now())
    .map(([id]) => c?.members.find((m) => m.userId === id)?.name.split(" ")[0])
    .filter(Boolean);
  const others = c?.members.filter((m) => m.userId !== myId) ?? [];
  const canDeleteAny = mayOpen(user, "teamchat", "delete");
  const canSend = mayOpen(user, "teamchat", "create") && !(c?.kind === "direct" && c.other && !c.other.active);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f6f0ea]">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-3 py-2.5">
        <button type="button" onClick={() => navigate("/app/team-chat")} aria-label={t("common.back")} className="flex h-10 w-10 items-center justify-center rounded-full text-text hover:bg-surface-muted lg:hidden">
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        {c?.kind === "group" ? (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
            <UsersRound size={20} aria-hidden="true" />
          </span>
        ) : (
          <ChatAvatar name={c?.name ?? ""} online={c?.other?.online} size={40} />
        )}
        <button type="button" className="min-w-0 flex-1 text-start" onClick={() => c?.kind === "group" && setInfoOpen(true)}>
          <span className="block truncate text-[0.9375rem] font-bold text-text">{c?.name ?? " "}</span>
          <span className="block truncate text-xs text-text-muted">
            {typers.length
              ? t("teamChat.typingNames", { names: typers.join(", ") })
              : c?.kind === "group"
                ? others.map((m) => m.name.split(" ")[0]).join(", ")
                : c?.other?.online
                  ? t("chat.online")
                  : c?.subtitle ?? ""}
          </span>
        </button>
        {c?.kind === "group" ? (
          <button type="button" onClick={() => setInfoOpen(true)} aria-label={t("teamChat.groupInfo")} className="flex h-10 w-10 items-center justify-center rounded-full text-text-muted hover:bg-surface-muted">
            <Info size={20} aria-hidden="true" />
          </button>
        ) : null}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6" aria-live="polite">
        {messages.data?.hasMore && (older.hasNextPage ?? true) ? (
          <div className="mb-3 text-center">
            <button
              type="button"
              disabled={older.isFetching}
              onClick={() => void (older.data ? older.fetchNextPage() : older.refetch())}
              className="rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-text-muted shadow-sm hover:text-text"
            >
              {t("teamChat.loadOlder")}
            </button>
          </div>
        ) : null}
        {messages.isLoading ? <p className="py-10 text-center text-sm text-text-muted">{t("common.loading")}</p> : null}
        {!messages.isLoading && !list.length ? (
          <p className="mx-auto mt-10 max-w-xs rounded-xl bg-surface/80 px-4 py-3 text-center text-sm text-text-muted">{t("teamChat.startHint")}</p>
        ) : null}
        {list.map((m, i) => {
          const prev = list[i - 1];
          const newDay = !prev || !sameDay(prev.createdAt, m.createdAt);
          return (
            <div key={m._id}>
              {newDay ? (
                <div className="my-3 text-center">
                  <span className="rounded-lg bg-surface/90 px-2.5 py-1 text-[0.6875rem] font-semibold text-text-muted shadow-sm">{dayLabel(m.createdAt)}</span>
                </div>
              ) : null}
              <TeamBubble
                message={m}
                mine={m.senderUserId === myId}
                showName={c?.kind === "group" && m.senderUserId !== myId && prev?.senderUserId !== m.senderUserId}
                seen={m.senderUserId === myId && others.length > 0 && others.every((o) => o.lastReadAt && o.lastReadAt >= m.createdAt)}
                canDelete={!m.deleted && m.kind !== "system" && (m.senderUserId === myId || canDeleteAny)}
                onReply={() => setReply(m)}
                onDelete={() => remove.mutate(m._id)}
                onMunshi={() => navigate("/app/ai", { state: { chatFile: { id: m._id, name: m.attachment?.name } } })}
              />
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {canSend ? (
        <div className="shrink-0 border-t border-border bg-surface px-3 py-2.5">
          {reply ? (
            <div className="mb-2 flex items-start gap-2 rounded-lg border-s-4 border-primary bg-surface-muted px-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-primary">{reply.senderName}</span>
                <span className="block truncate text-sm text-text-muted">{teamPreview(t, reply)}</span>
              </span>
              <button type="button" onClick={() => setReply(null)} aria-label={t("common.cancel")} className="text-text-muted hover:text-text">
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ) : null}
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label={t("teamChat.attach")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-surface-muted hover:text-primary disabled:opacity-50"
            >
              <Paperclip size={20} aria-hidden="true" className={uploading ? "animate-pulse" : undefined} />
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label={t("teamChat.share")}
              title={t("teamChat.share")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-surface-muted hover:text-primary"
            >
              <Share2 size={19} aria-hidden="true" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept={FILE_ACCEPT}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void sendFile(file);
              }}
            />
            <textarea
              value={text}
              rows={1}
              onChange={(e) => {
                setText(e.target.value);
                sendTeamTyping(chatId, Boolean(e.target.value.trim()));
              }}
              onKeyDown={onKey}
              placeholder={t("teamChat.placeholder")}
              aria-label={t("teamChat.placeholder")}
              className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-border bg-surface-muted px-4 py-2.5 text-[0.9375rem] text-text outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={sendText}
              disabled={!text.trim() || send.isPending}
              aria-label={t("chat.send")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-white shadow-brand disabled:opacity-50"
            >
              <SendHorizontal size={19} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <p className="shrink-0 border-t border-border bg-surface px-4 py-3 text-center text-sm text-text-muted">{t("teamChat.cantSend")}</p>
      )}

      {c ? <ShareRecordDialog open={shareOpen} onClose={() => setShareOpen(false)} onShare={(card) => send.mutate({ kind: "card", card, replyToId: reply?._id })} /> : null}
      {c && c.kind === "group" ? <GroupInfoDialog open={infoOpen} chat={c} onClose={() => setInfoOpen(false)} onChanged={(next) => putTeamChat(qc, next)} /> : null}
    </div>
  );
}

function TeamBubble({
  message: m,
  mine,
  showName,
  seen,
  canDelete,
  onReply,
  onDelete,
  onMunshi,
}: {
  message: TeamMessage;
  mine: boolean;
  showName: boolean;
  seen: boolean;
  canDelete: boolean;
  onReply: () => void;
  onDelete: () => void;
  onMunshi: () => void;
}) {
  const { t } = useTranslation();
  if (m.kind === "system")
    return (
      <div className="my-2 text-center">
        <span className="rounded-lg bg-[#fff3c4] px-2.5 py-1 text-xs text-text-muted shadow-sm">{teamPreview(t, m)}</span>
      </div>
    );
  const readable = munshiCanRead(m);
  return (
    <div className={clsx("group my-1 flex", mine ? "justify-end" : "justify-start")}>
      <div className={clsx("relative max-w-[85%] sm:max-w-[70%]", mine ? "items-end" : "items-start")}>
        <div className={clsx("rounded-2xl px-3 py-2 shadow-sm", mine ? "rounded-ee-md bg-[#ffe7d6]" : "rounded-es-md bg-surface")}>
          {showName ? <p className="mb-0.5 text-xs font-bold text-primary">{m.senderName}</p> : null}
          {m.replyTo ? (
            <div className="mb-1.5 rounded-lg border-s-4 border-primary/60 bg-black/5 px-2 py-1">
              <p className="text-[0.6875rem] font-semibold text-primary">{m.replyTo.senderName}</p>
              <p className="truncate text-xs text-text-muted">{m.replyTo.text || t(`chat.kind.${m.replyTo.kind}`, { defaultValue: "" })}</p>
            </div>
          ) : null}
          {m.deleted ? (
            <p className="text-sm italic text-text-muted">{t("teamChat.deleted")}</p>
          ) : (
            <>
              {m.kind === "image" && m.attachment ? (
                <a href={m.attachment.url} target="_blank" rel="noreferrer" className="block">
                  <img src={m.attachment.url} alt={m.attachment.name ?? t("chat.kind.image")} loading="lazy" className="max-h-72 w-full rounded-xl object-cover" />
                </a>
              ) : null}
              {m.kind === "file" && m.attachment ? (
                <a href={m.attachment.url} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 rounded-xl bg-black/5 px-3 py-2.5 hover:bg-black/10">
                  <FileText size={22} className="shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-text">{m.attachment.name ?? t("chat.kind.file")}</span>
                    {m.attachment.size ? <span className="block text-xs text-text-muted">{fileSize(m.attachment.size)}</span> : null}
                  </span>
                </a>
              ) : null}
              {m.kind === "voice" && m.attachment ? <audio controls src={m.attachment.url} className="h-10 max-w-full" /> : null}
              {m.card ? <SharedCard card={m.card} /> : null}
              {m.text ? <p className={clsx("whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed text-text", (m.attachment || m.card) && "mt-1.5")}>{m.text}</p> : null}
            </>
          )}
          <p className="mt-0.5 flex items-center justify-end gap-1 text-[0.6875rem] text-text-muted">
            {timeOf(m.createdAt)}
            {mine && !m.deleted ? seen ? <CheckCheck size={14} className="text-sky-500" aria-label={t("teamChat.seen")} /> : <Check size={14} aria-hidden="true" /> : null}
          </p>
        </div>
        {readable ? (
          <button
            type="button"
            onClick={onMunshi}
            className="mt-1 inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-primary shadow-sm hover:bg-primary-container"
          >
            <Sparkles size={13} aria-hidden="true" />
            {t("chat.menu.sendToMunshi")}
          </button>
        ) : null}
        {!m.deleted ? (
          <div
            className={clsx(
              "absolute top-1 hidden gap-1 group-hover:flex group-focus-within:flex",
              mine ? "-start-20" : "-end-20"
            )}
          >
            <button type="button" onClick={onReply} aria-label={t("chat.menu.reply")} className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-text-muted shadow-sm hover:text-primary">
              <Reply size={15} aria-hidden="true" />
            </button>
            {canDelete ? (
              <button type="button" onClick={onDelete} aria-label={t("common.delete")} className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-text-muted shadow-sm hover:text-danger">
                <Trash2 size={15} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

const money = (n?: number) => `₹${(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/** A bill / purchase / item someone shared: a snapshot; opening the record follows the reader's own role. */
function SharedCard({ card }: { card: TeamCard }) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const d = card.data;
  const module: Module = card.type === "bill" ? "sales" : card.type === "purchase" ? "purchases" : "products";
  const href = card.type === "bill" ? `/app/invoices/${card.refId}` : card.type === "purchase" ? `/app/purchases/${card.refId}` : `/app/inventory/${card.refId}`;
  const Icon = card.type === "bill" ? ReceiptText : card.type === "purchase" ? Truck : Package;
  return (
    <div className="w-64 max-w-full overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center gap-2 bg-primary-container/60 px-3 py-2">
        <Icon size={16} className="text-primary" aria-hidden="true" />
        <span className="text-xs font-bold uppercase tracking-wide text-primary">{t(`teamChat.card.${card.type}`)}</span>
        {d.cancelled ? <span className="ms-auto rounded bg-danger/10 px-1.5 text-[0.6875rem] font-semibold text-danger">{t("teamChat.card.cancelled")}</span> : null}
      </div>
      <div className="space-y-1 px-3 py-2.5">
        {card.type === "product" ? (
          <>
            {d.imageUrl ? <img src={d.imageUrl} alt="" className="mb-1.5 h-28 w-full rounded-lg object-cover" /> : null}
            <p className="font-bold text-text">{d.name}</p>
            <p className="text-sm text-text-muted">
              {money(d.price)} / {d.unit}
              {d.sku ? ` · ${d.sku}` : ""}
            </p>
          </>
        ) : (
          <>
            <p className="flex items-baseline justify-between gap-2">
              <span className="font-bold text-text">{d.number}</span>
              <span className="text-xs text-text-muted">{d.date ? new Date(d.date).toLocaleDateString() : ""}</span>
            </p>
            {d.party ? <p className="truncate text-sm text-text">{d.party}</p> : null}
            {d.firstItems?.length ? (
              <p className="truncate text-xs text-text-muted">
                {d.firstItems.join(", ")}
                {(d.lines ?? 0) > d.firstItems.length ? ` +${(d.lines ?? 0) - d.firstItems.length}` : ""}
              </p>
            ) : null}
            <p className="flex justify-between pt-1 text-sm">
              <span className="text-text-muted">{t("teamChat.card.total")}</span>
              <span className="font-bold text-text">{money(d.total)}</span>
            </p>
            {(d.due ?? 0) > 0 ? (
              <p className="flex justify-between text-sm">
                <span className="text-text-muted">{t("teamChat.card.due")}</span>
                <span className="font-semibold text-danger">{money(d.due)}</span>
              </p>
            ) : null}
          </>
        )}
      </div>
      {mayOpen(user, module) ? (
        <Link to={href} className="block border-t border-border px-3 py-2 text-center text-sm font-semibold text-primary hover:bg-surface-muted">
          {t("teamChat.card.open")}
        </Link>
      ) : null}
    </div>
  );
}
