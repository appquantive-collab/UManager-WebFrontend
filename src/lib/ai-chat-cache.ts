import type { AiChatMessage } from "./ai-chat-api";

/** Keep freshly returned replies visible while history refreshes in the background. */
export function mergeAiChatMessages(existing: AiChatMessage[] = [], incoming: AiChatMessage[]): AiChatMessage[] {
  const byId = new Map(existing.map(message => [message._id, message]));
  // Incoming versions also carry the latest workflow confirmation/status changes.
  for (const message of incoming) byId.set(message._id, message);
  return [...byId.values()]
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a._id.localeCompare(b._id))
    .slice(-100);
}
