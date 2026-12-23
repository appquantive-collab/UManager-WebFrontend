import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { create } from "zustand";
import { useAuthStore } from "../../lib/auth-store";
import { connectChat } from "../../lib/chat-socket";
import { showLocalNotification } from "../../lib/push";
import { markTeamRead, teamChatKeys, teamPreview, type TeamChat, type TeamMessage } from "../../lib/team-chat-api";

/** Live team chat state: which chat is open, and who is typing where. */
interface TeamLiveState {
  activeChatId: string | null;
  /** chatId → userId → typing expiry (ms). */
  typing: Record<string, Record<string, number>>;
}
export const useTeamLive = create<TeamLiveState>(() => ({ activeChatId: null, typing: {} }));

let lastTypingSent = 0;
/** Tell the others in this chat I'm typing (at most every 2.5 s) or stopped. */
export function sendTeamTyping(chatId: string, typing: boolean) {
  const socket = connectChat();
  if (!socket.connected) return;
  const now = Date.now();
  if (typing && now - lastTypingSent < 2500) return;
  lastTypingSent = typing ? now : 0;
  socket.emit("team:typing", { chatId, typing });
}

/** Puts a message into the open chat's cache (new, or an update such as "deleted"). */
export function upsertTeamMessage(qc: QueryClient, msg: TeamMessage) {
  qc.setQueryData<{ messages: TeamMessage[]; hasMore: boolean }>(teamChatKeys.messages(msg.chatId), (old) => {
    if (!old) return old;
    const i = old.messages.findIndex((m) => m._id === msg._id || (msg.clientId && m.clientId === msg.clientId));
    if (i >= 0) {
      const messages = [...old.messages];
      messages[i] = msg;
      return { ...old, messages };
    }
    return { ...old, messages: [...old.messages, msg] };
  });
}

/** Keeps a chat's summary (list row, header) fresh. */
export function putTeamChat(qc: QueryClient, chat: TeamChat) {
  qc.setQueryData<TeamChat[]>(teamChatKeys.list, (old) => {
    if (!old) return old;
    const rest = old.filter((c) => c._id !== chat._id);
    return [chat, ...rest].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  });
  qc.setQueryData(teamChatKeys.one(chat._id), chat);
}

/** Team chat events from the shared live connection → cached data, toasts, notifications. */
export function TeamChatLive() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const myId = useAuthStore((s) => s.user?.userId ?? null);

  useEffect(() => {
    if (!myId) return;
    const socket = connectChat();

    const onMessage = (msg: TeamMessage) => {
      upsertTeamMessage(qc, msg);
      if (msg.senderUserId === myId || msg.kind === "system" || msg.deleted) return;
      useTeamLive.setState((s) => {
        const chat = { ...(s.typing[msg.chatId] ?? {}) };
        delete chat[msg.senderUserId];
        return { typing: { ...s.typing, [msg.chatId]: chat } };
      });
      const looking = useTeamLive.getState().activeChatId === msg.chatId && document.visibilityState === "visible";
      if (looking) {
        void markTeamRead(msg.chatId).catch(() => undefined);
        return;
      }
      void qc.invalidateQueries({ queryKey: teamChatKeys.unread });
      const chat = qc.getQueryData<TeamChat[]>(teamChatKeys.list)?.find((c) => c._id === msg.chatId);
      const title = chat?.kind === "group" ? `${chat.name} · ${msg.senderName}` : msg.senderName;
      const body = teamPreview(t, msg);
      const url = `/app/team-chat/${msg.chatId}`;
      if (document.visibilityState === "hidden") void showLocalNotification(title, body, url, `team-${msg.chatId}`);
      else toast(title, { description: body, id: `team-${msg.chatId}`, action: { label: t("chat.open"), onClick: () => navigate(url) } });
    };
    const onChat = (chat: TeamChat) => {
      // My own copy: when I'm looking at it, it is read.
      const looking = useTeamLive.getState().activeChatId === chat._id && document.visibilityState === "visible";
      putTeamChat(qc, looking ? { ...chat, unread: 0 } : chat);
      if (!qc.getQueryData(teamChatKeys.list)) void qc.invalidateQueries({ queryKey: teamChatKeys.list });
      void qc.invalidateQueries({ queryKey: teamChatKeys.unread });
    };
    const onRead = (r: { chatId: string; userId: string; at: string }) => {
      const mark = (c: TeamChat | undefined) =>
        c ? { ...c, members: c.members.map((m) => (m.userId === r.userId ? { ...m, lastReadAt: r.at } : m)) } : c;
      qc.setQueryData<TeamChat>(teamChatKeys.one(r.chatId), mark);
      qc.setQueryData<TeamChat[]>(teamChatKeys.list, (old) => old?.map((c) => (c._id === r.chatId ? mark(c)! : c)));
    };
    const onTyping = (e: { chatId: string; userId: string; typing: boolean }) =>
      useTeamLive.setState((s) => {
        const chat = { ...(s.typing[e.chatId] ?? {}) };
        if (e.typing) chat[e.userId] = Date.now() + 5000;
        else delete chat[e.userId];
        return { typing: { ...s.typing, [e.chatId]: chat } };
      });
    const onRemoved = (e: { chatId: string }) => {
      qc.setQueryData<TeamChat[]>(teamChatKeys.list, (old) => old?.filter((c) => c._id !== e.chatId));
      if (useTeamLive.getState().activeChatId === e.chatId) navigate("/app/team-chat", { replace: true });
    };
    const onConnect = () => {
      void qc.invalidateQueries({ queryKey: teamChatKeys.list });
      void qc.invalidateQueries({ queryKey: teamChatKeys.unread });
      const active = useTeamLive.getState().activeChatId;
      if (active) void qc.invalidateQueries({ queryKey: teamChatKeys.messages(active) });
    };

    socket.on("team:message", onMessage);
    socket.on("team:chat", onChat);
    socket.on("team:read", onRead);
    socket.on("team:typing", onTyping);
    socket.on("team:removed", onRemoved);
    socket.on("connect", onConnect);
    const sweep = setInterval(() => {
      const now = Date.now();
      const typing = useTeamLive.getState().typing;
      const stale = Object.values(typing).some((users) => Object.values(users).some((until) => until < now));
      if (stale)
        useTeamLive.setState({
          typing: Object.fromEntries(Object.entries(typing).map(([id, users]) => [id, Object.fromEntries(Object.entries(users).filter(([, until]) => until >= now))])),
        });
    }, 1500);
    return () => {
      clearInterval(sweep);
      socket.off("team:message", onMessage);
      socket.off("team:chat", onChat);
      socket.off("team:read", onRead);
      socket.off("team:typing", onTyping);
      socket.off("team:removed", onRemoved);
      socket.off("connect", onConnect);
    };
  }, [myId, qc, navigate, t]);

  return null;
}
