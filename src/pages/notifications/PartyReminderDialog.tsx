import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Dialog } from "../../components/ui/Dialog";
import { Button } from "../../components/ui/Button";
import { previewPartyReminder, sendPartyReminder } from "../../lib/notifications-api";
import { showError } from "../../lib/toast";

export function PartyReminderDialog({ kind, id, onClose }: { kind: "customer" | "supplier"; id: string; onClose: () => void }) {
  const { t } = useTranslation();
  const preview = useQuery({ queryKey: ["party-reminder-preview", kind, id], queryFn: () => previewPartyReminder(kind, id), staleTime: 0 });
  const [email, setEmail] = useState<boolean | null>(null), [app, setApp] = useState<boolean | null>(null);
  const send = useMutation({ mutationFn: () => sendPartyReminder(kind, id, { token: preview.data!.token, email: email ?? preview.data!.emailAvailable, app: app ?? preview.data!.appAvailable }), onError: (error: Error) => showError(error.message) });
  const data = preview.data;
  return <Dialog open title={t("notificationCenter.reminderPreview")} onClose={() => { if (!send.isPending) onClose(); }}>
    {preview.isPending ? <p>{t("khata.loading")}</p> : preview.isError ? <div role="alert" className="space-y-3"><p className="text-sm text-danger">{preview.error.message}</p><Button variant="secondary" onClick={() => void preview.refetch()}>{t("khata.retry")}</Button></div> : data ? <div className="space-y-4">
      <p className="text-sm font-semibold">{data.name}{data.email && <span className="block break-all text-xs font-normal text-text-muted">{data.email}</span>}</p>
      <div className="space-y-2 rounded-xl border border-border bg-surface-muted p-4"><h3 className="text-sm font-bold">{data.title}</h3><p className="whitespace-pre-wrap text-sm leading-6">{data.body}</p></div>
      <p className="text-xs leading-5 text-text-muted">{t("notificationCenter.reminderHint")}</p>
      {send.isSuccess || data.existing ? <div role="status" className="rounded-xl bg-primary/5 p-3 text-sm">{t(send.isSuccess ? "notificationCenter.queued" : "notificationCenter.alreadyQueued")}<p className="mt-2 text-xs text-text-muted">{t("notificationCenter.deliveryStatus")}: {t(`notificationCenter.status.${send.data?.emailStatus ?? data.existing?.emailStatus}`)} / {t(`notificationCenter.status.${send.data?.appStatus ?? data.existing?.appStatus}`)}</p></div> : <>
        {data.emailAvailable && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={email ?? data.emailAvailable} onChange={e => setEmail(e.target.checked)} />{t("notificationCenter.emailChannel")}</label>}
        {data.appAvailable && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={app ?? data.appAvailable} onChange={e => setApp(e.target.checked)} />{t("notificationCenter.appChannel")}</label>}
        {!data.emailAvailable && <p className="text-xs text-text-muted">{t(!data.emailConfigured ? "notificationCenter.emailSetup" : "notificationCenter.contactEmailMissing")}</p>}
        {!data.appAvailable && <p className="text-xs text-text-muted">{t("notificationCenter.appUnavailable")}</p>}
        <Button className="w-full" isLoading={send.isPending} disabled={!(email ?? data.emailAvailable) && !(app ?? data.appAvailable)} onClick={() => send.mutate()}>{t("notificationCenter.confirmSend")}</Button>
      </>}
    </div> : null}
  </Dialog>;
}
