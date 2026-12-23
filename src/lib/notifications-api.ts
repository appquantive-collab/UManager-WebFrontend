import { apiFetch } from "./api";
export type NotificationCategory = "chat" | "payments" | "inventory" | "payroll" | "munshi" | "updates" | "approvals";
export interface BusinessNotification {
  _id: string; category: NotificationCategory; title: string; body: string; url: string; readAt: string | null; createdAt: string;
}
export interface NotificationPage { items: BusinessNotification[]; unreadCount: number; nextCursor: string | null }
export interface NotificationPreferences {
  pushEnabled: boolean; emailEnabled: boolean; categories: Record<NotificationCategory, boolean>;
  allowedCategories: NotificationCategory[]; emailAddress: string | null; emailConfigured: boolean; pushConfigured: boolean;
}
export type NotificationPreferencesPatch = Partial<Pick<NotificationPreferences, "pushEnabled" | "emailEnabled">> & { categories?: Partial<NotificationPreferences["categories"]> };
export const listNotifications = (unread = false, before?: string) => {
  const query = new URLSearchParams({ unread: String(unread) });
  if (before) query.set("before", before);
  return apiFetch<NotificationPage>(`/notifications?${query}`);
};
export const getNotificationUnread = () => apiFetch<{ count: number }>("/notifications/unread");
export const getNotificationPreferences = () => apiFetch<NotificationPreferences>("/notifications/preferences");
export const updateNotificationPreferences = (patch: NotificationPreferencesPatch) => apiFetch<NotificationPreferences>("/notifications/preferences", { method: "PATCH", body: JSON.stringify(patch) });
export const markNotificationRead = (id: string) => apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
export const markAllNotificationsRead = () => apiFetch<void>("/notifications/read-all", { method: "POST" });
export interface PartyReminderPreview {
  name: string; email: string | null; balance: number; title: string; body: string;
  emailAvailable: boolean; appAvailable: boolean; emailConfigured: boolean; token: string;
  existing: { emailStatus: string; appStatus: string; createdAt: string } | null;
}
export const previewPartyReminder = (kind: "customer" | "supplier", id: string) => apiFetch<PartyReminderPreview>("/notifications/party-reminders/preview", { method: "POST", body: JSON.stringify({ kind, id }) });
export const sendPartyReminder = (kind: "customer" | "supplier", id: string, input: { token: string; email: boolean; app: boolean }) => apiFetch<{ _id: string; emailStatus: string; appStatus: string }>("/notifications/party-reminders", { method: "POST", body: JSON.stringify({ kind, id, ...input }) });
