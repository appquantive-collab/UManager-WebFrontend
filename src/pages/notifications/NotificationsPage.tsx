import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Bell, CheckCheck, ChevronRight, Mail } from "lucide-react";
import clsx from "clsx";
import { Button } from "../../components/ui/Button";
import { useAuthStore } from "../../lib/auth-store";
import { getNotificationPreferences, listNotifications, markAllNotificationsRead, markNotificationRead, updateNotificationPreferences, type NotificationPreferencesPatch } from "../../lib/notifications-api";
import { showError } from "../../lib/toast";

export function NotificationsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const userId = useAuthStore(s => s.user?.userId);
  const client = useQueryClient();
  const [tab, setTab] = useState("all");
  const inbox = useInfiniteQuery({ queryKey: ["notifications", userId, "inbox", tab === "unread"], initialPageParam: undefined as string | undefined, queryFn: ({ pageParam }) => listNotifications(tab === "unread", pageParam), getNextPageParam: page => page.nextCursor ?? undefined, enabled: tab !== "settings", refetchInterval: 30_000 });
  const prefs = useQuery({ queryKey: ["notifications", userId, "preferences"], queryFn: getNotificationPreferences });
  const refresh = () => { void client.invalidateQueries({ queryKey: ["notifications"] }); };
  const save = useMutation({ mutationFn: (patch: NotificationPreferencesPatch) => updateNotificationPreferences(patch), onSuccess: data => { client.setQueryData(["notifications", userId, "preferences"], data); refresh(); }, onError: (e: Error) => showError(e.message) });
  const readAll = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: refresh, onError: (e: Error) => showError(e.message) });
  const settings = prefs.data;
  const rows = inbox.data?.pages.flatMap(page => page.items) ?? [];
  return <div className="mx-auto max-w-3xl space-y-5">
    <div><h1 className="flex items-center gap-2 text-xl font-bold"><Bell size={22} className="text-primary" />{t("notificationCenter.title")}</h1><p className="mt-2 text-sm leading-6 text-text-muted">{t("notificationCenter.intro")}</p></div>
    <div className="flex gap-1 rounded-xl bg-surface-variant p-1" role="tablist" aria-label={t("notificationCenter.title")}>{["all", "unread", "settings"].map(key => <button key={key} type="button" role="tab" aria-selected={tab === key} className={clsx("min-h-11 flex-1 rounded-lg px-3 text-sm font-semibold", tab === key ? "bg-surface text-primary shadow-sm" : "text-text-muted")} onClick={() => setTab(key)}>{t(`notificationCenter.${key}`)}</button>)}</div>
    {tab === "settings" ? prefs.isPending ? <p>{t("khata.loading")}</p> : prefs.isError ? <Button onClick={() => void prefs.refetch()}>{t("khata.retry")}</Button> : settings ? <>
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5"><h2 className="flex items-center gap-2 font-bold"><Bell size={18} />{t("notificationCenter.push")}</h2><Toggle label={t("notificationCenter.pushEnabled")} checked={settings.pushEnabled} disabled={save.isPending} onChange={value => save.mutate({ pushEnabled: value })} /><p className="text-xs leading-5 text-text-muted">{t("notificationCenter.pushHint")}</p>{!settings.pushConfigured && <p className="text-xs text-text-muted">{t("notificationCenter.pushSetup")}</p>}</section>
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5"><h2 className="flex items-center gap-2 font-bold"><Mail size={18} />{t("notificationCenter.email")}</h2><p className="break-all text-sm text-text-muted">{settings.emailAddress || t("notificationCenter.emailMissing")}</p><Toggle label={t("notificationCenter.emailEnabled")} checked={settings.emailEnabled} disabled={save.isPending || !settings.emailAddress} onChange={value => save.mutate({ emailEnabled: value })} /><p className="text-xs leading-5 text-text-muted">{t(settings.emailConfigured ? "notificationCenter.emailHint" : "notificationCenter.emailSetup")}</p>{!settings.emailAddress && <Link to="/app/settings?tab=profile" className="text-sm font-semibold text-primary">{t("notificationCenter.editProfile")}</Link>}</section>
      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5"><h2 className="font-bold">{t("notificationCenter.categories")}</h2>{settings.allowedCategories.map(category => <Toggle key={category} label={t(`notificationCenter.category.${category}`)} checked={settings.categories[category]} disabled={save.isPending} onChange={value => save.mutate({ categories: { [category]: value } })} />)}</section>
    </> : null : <>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-text-muted">{t("notificationCenter.unreadCount", { count: inbox.data?.pages[0]?.unreadCount ?? 0 })}</p><Button variant="ghost" disabled={!inbox.data?.pages[0]?.unreadCount} isLoading={readAll.isPending} onClick={() => readAll.mutate()}><CheckCheck size={17} />{t("notificationCenter.readAll")}</Button></div>
      {inbox.isPending ? <p className="p-8 text-text-muted">{t("khata.loading")}</p> : inbox.isError ? <div role="alert"><p className="text-sm text-danger">{t("khata.error")}</p><Button onClick={() => void inbox.refetch()}>{t("khata.retry")}</Button></div> : !rows.length ? <div className="rounded-2xl border border-dashed border-border p-10 text-center"><Bell size={30} className="mx-auto text-text-muted" /><h2 className="mt-3 font-bold">{t("notificationCenter.empty")}</h2><p className="mt-2 text-sm text-text-muted">{t("notificationCenter.emptyHint")}</p></div> : <div className="space-y-3">{rows.map(row => <button key={row._id} type="button" className={clsx("flex w-full items-center gap-4 rounded-2xl border p-4 text-start sm:p-5", row.readAt ? "border-border bg-surface" : "border-primary/20 bg-primary/5")} onClick={async () => { if (!row.readAt) { try { await markNotificationRead(row._id); refresh(); } catch { /* Opening cached content remains possible offline. */ } } if (/^\/app(?:\/|\?|$)/.test(row.url) && !row.url.includes("//") && !row.url.includes("\\")) navigate(row.url); }}><div className="min-w-0 flex-1 space-y-1.5"><p className="text-xs font-semibold text-primary">{t(`notificationCenter.category.${row.category}`)}</p><h2 className="text-sm font-bold">{row.title}</h2><p className="break-words text-sm leading-6 text-text-muted">{row.body}</p><p className="text-xs text-text-muted">{new Date(row.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</p></div>{!row.readAt && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}<ChevronRight size={17} className="shrink-0 text-text-muted" /></button>)}</div>}
      {inbox.hasNextPage && <Button variant="secondary" className="w-full" isLoading={inbox.isFetchingNextPage} onClick={() => void inbox.fetchNextPage()}>{t("notificationCenter.loadMore")}</Button>}
    </>}
  </div>;
}
function Toggle({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled: boolean; onChange: (value: boolean) => void }) {
  return <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm"><span>{label}</span><input type="checkbox" role="switch" className="h-5 w-5 shrink-0 accent-primary disabled:opacity-50" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} /></label>;
}
