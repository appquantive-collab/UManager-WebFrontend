import type { TFunction } from "i18next";
import { apiFetch, apiUpload } from "./api";

/**
 * Team chat: messages, files and shared records between the people of one
 * business (owner, managers, staff with a login). Who can message whom comes
 * from each person's role; customers and suppliers are never in it.
 */

export type TeamCardType = "bill" | "purchase" | "product";
export type TeamMessageKind = "text" | "image" | "file" | "voice" | "card" | "system";

export interface TeamPerson {
  userId: string;
  name: string;
  role: string;
  roleName: string | null;
  designation: string | null;
  department: string | null;
  departmentId: string | null;
  reportsTo: string | null;
  online: boolean;
}

export interface TeamChatMemberView {
  userId: string;
  name: string;
  designation: string | null;
  admin: boolean;
  active: boolean;
  lastReadAt: string | null;
}

export interface TeamChat {
  _id: string;
  kind: "direct" | "group";
  name: string;
  subtitle: string | null;
  other: { userId: string; online: boolean; active: boolean } | null;
  members: TeamChatMemberView[];
  isAdmin: boolean;
  unread: number;
  lastMessage: { text: string; kind: TeamMessageKind; mine: boolean; senderName: string; createdAt: string; seen: boolean | null } | null;
  lastMessageAt: string;
}

export interface TeamAttachment {
  url: string;
  name?: string;
  size?: number;
  mime?: string;
  durationSec?: number;
}

export interface TeamCard {
  type: TeamCardType;
  refId: string;
  data: {
    number?: string;
    party?: string;
    date?: string;
    lines?: number;
    firstItems?: string[];
    total?: number;
    paid?: number;
    due?: number;
    cancelled?: boolean;
    name?: string;
    sku?: string;
    unit?: string;
    price?: number;
    imageUrl?: string | null;
  };
}

export interface TeamMessage {
  _id: string;
  chatId: string;
  senderUserId: string;
  senderName: string;
  kind: TeamMessageKind;
  text: string;
  attachment: TeamAttachment | null;
  card: TeamCard | null;
  replyTo: { messageId: string; text: string; kind: TeamMessageKind; senderName: string } | null;
  system: { event: "created" | "added" | "removed" | "left" | "renamed"; by: string; names?: string[] } | null;
  clientId: string | null;
  deleted: boolean;
  createdAt: string;
}

export interface TeamSendInput {
  clientId?: string;
  kind: Exclude<TeamMessageKind, "system">;
  text?: string;
  attachment?: TeamAttachment;
  card?: { type: TeamCardType; refId: string };
  replyToId?: string;
}

export const teamChatKeys = {
  list: ["team-chat", "list"] as const,
  unread: ["team-chat", "unread"] as const,
  contacts: ["team-chat", "contacts"] as const,
  one: (id: string) => ["team-chat", "one", id] as const,
  messages: (id: string) => ["team-chat", "messages", id] as const,
};

export const listTeamChats = (): Promise<TeamChat[]> => apiFetch("/team-chat");
export const getTeamUnread = (): Promise<{ total: number }> => apiFetch("/team-chat/unread");
export const listTeamContacts = (): Promise<TeamPerson[]> => apiFetch("/team-chat/contacts");
export const getTeamChat = (id: string): Promise<TeamChat> => apiFetch(`/team-chat/${id}`);
export const listTeamMessages = (id: string, before?: string): Promise<{ messages: TeamMessage[]; hasMore: boolean }> =>
  apiFetch(`/team-chat/${id}/messages${before ? `?before=${encodeURIComponent(before)}` : ""}`);
export const startDirectChat = (userId: string): Promise<TeamChat> => apiFetch("/team-chat/direct", { method: "POST", body: JSON.stringify({ userId }) });
export const createTeamGroup = (name: string, memberIds: string[]): Promise<TeamChat> =>
  apiFetch("/team-chat/groups", { method: "POST", body: JSON.stringify({ name, memberIds }) });
export const updateTeamGroup = (id: string, input: { name?: string; add?: string[]; remove?: string[] }): Promise<TeamChat> =>
  apiFetch(`/team-chat/${id}`, { method: "PATCH", body: JSON.stringify(input) });
export const leaveTeamGroup = (id: string): Promise<void> => apiFetch(`/team-chat/${id}/leave`, { method: "POST" });
export const sendTeamMessage = (id: string, input: TeamSendInput): Promise<TeamMessage> =>
  apiFetch(`/team-chat/${id}/messages`, { method: "POST", body: JSON.stringify(input) });
export const markTeamRead = (id: string): Promise<void> => apiFetch(`/team-chat/${id}/read`, { method: "POST" });
export const deleteTeamMessage = (messageId: string): Promise<TeamMessage> => apiFetch(`/team-chat/messages/${messageId}`, { method: "DELETE" });

export function uploadTeamFile(file: Blob, name: string): Promise<Required<Pick<TeamAttachment, "url" | "name" | "size" | "mime">>> {
  const form = new FormData();
  form.append("file", file, name);
  return apiUpload("/team-chat/upload", form);
}

/** Munshi can read photos and PDFs (to make a bill / purchase / expense from them). */
export function munshiCanRead(m: Pick<TeamMessage, "deleted" | "kind" | "attachment">): boolean {
  if (m.deleted || !m.attachment) return false;
  if (m.kind === "image") return true;
  return m.kind === "file" && (m.attachment.mime === "application/pdf" || /\.pdf$/i.test(m.attachment.name ?? ""));
}

/** One line for a message: in the list, a notification, a reply. */
export function teamPreview(t: TFunction, m: Pick<TeamMessage, "kind" | "text" | "attachment" | "card" | "system" | "deleted">): string {
  if (m.deleted) return t("teamChat.deleted");
  if (m.kind === "text") return m.text;
  if (m.kind === "system" && m.system) return t(`teamChat.system.${m.system.event}`, { by: m.system.by, names: (m.system.names ?? []).join(", ") });
  if (m.kind === "image") return `📷 ${m.text || t("chat.kind.image")}`;
  if (m.kind === "voice") return `🎤 ${t("chat.kind.voice")}`;
  if (m.kind === "file") return `📄 ${m.attachment?.name || t("chat.kind.file")}`;
  if (m.card?.type === "product") return `📦 ${m.card.data.name ?? ""}`;
  if (m.card) return `🧾 ${m.card.data.number ?? ""}`;
  return "";
}
