import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AlertTriangle, FileText, Lock, Scale, ShieldCheck, Trash2 } from "lucide-react";
import { InfoCard, InfoPoints, SettingsColumns } from "./SettingsLayout";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { deleteAccount, getProfile } from "../../lib/auth-api";
import { ApiError } from "../../lib/api";
import { useAuthStore } from "../../lib/auth-store";
import { showError, showSuccess } from "../../lib/toast";

const card = "max-w-2xl xl:max-w-none space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card";

/** What we promise about the shop's data, the policies, and (owner only) deleting the account for good. */
export function PrivacySettings() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.user?.role);
  const clearSession = useAuthStore((state) => state.clearSession);
  const isOwner = role === "OWNER";
  const profile = useQuery({ queryKey: ["profile"], queryFn: getProfile, staleTime: 60_000, enabled: isOwner });
  const businessName = profile.data?.tenant?.businessName ?? "";

  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [understood, setUnderstood] = useState(false);
  const nameMatches = businessName !== "" && typed.trim().replace(/\s+/g, " ").toLowerCase() === businessName.trim().replace(/\s+/g, " ").toLowerCase();

  const remove = useMutation({
    mutationFn: () => deleteAccount(typed),
    onSuccess: () => {
      queryClient.clear();
      clearSession();
      showSuccess(t("privacy.deleted"));
      navigate("/", { replace: true });
    },
    onError: (err) => showError(err instanceof ApiError ? err.message : t("privacy.deleteFailed")),
  });
  const close = () => {
    if (remove.isPending) return;
    setOpen(false);
    setTyped("");
    setUnderstood(false);
  };

  return (
    <>
    <SettingsColumns
      main={
    <>
      <div className={card}>
        <div className="flex items-start gap-3">
          <ShieldCheck size={22} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h3 className="text-base font-bold text-text">{t("privacy.title")}</h3>
            <p className="mt-0.5 text-sm text-text-muted">{t("privacy.body")}</p>
          </div>
        </div>
        <ul className="list-disc space-y-1.5 ps-5 text-sm leading-relaxed text-text">
          <li>{t("privacy.points.yours")}</li>
          <li>{t("privacy.points.noMonitoring")}</li>
          <li>{t("privacy.points.encrypted")}</li>
          <li>{t("privacy.points.marketing")}</li>
          <li>{t("privacy.points.delete")}</li>
        </ul>
      </div>

      {isOwner ? (
        <div className={`${card} border-danger/40`}>
          <div className="flex items-start gap-3">
            <Trash2 size={20} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-danger">{t("privacy.deleteTitle")}</h3>
              <p className="mt-0.5 text-sm text-text-muted">{t("privacy.deleteBody")}</p>
            </div>
          </div>
          <Button variant="danger" onClick={() => setOpen(true)}>
            <Trash2 size={16} className="me-1.5" aria-hidden="true" />
            {t("privacy.deleteButton")}
          </Button>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-text-muted">
          <Lock size={15} aria-hidden="true" />
          {t("privacy.ownerOnly")}
        </p>
      )}
    </>
      }
      side={
        <>
          <InfoCard icon={Scale} title={t("settingsSide.privacy.rightsTitle")}>
            <InfoPoints items={[1, 2, 3, 4].map((n) => t(`settingsSide.privacy.right${n}`))} />
          </InfoCard>
          <InfoCard icon={FileText} title={t("settingsSide.privacy.linksTitle")}>
            <p className="text-sm leading-loose">
              <Link to="/privacy" target="_blank" className="font-semibold text-primary hover:underline">
                {t("auth.register.privacyPolicy")}
              </Link>
              {" · "}
              <Link to="/terms" target="_blank" className="font-semibold text-primary hover:underline">
                {t("auth.register.terms")}
              </Link>
              {" · "}
              <a href="mailto:namastey@voicemunshi.com" className="font-semibold text-primary hover:underline">
                {t("privacy.grievance")}
              </a>
            </p>
          </InfoCard>
        </>
      }
    />
      <Dialog open={open} onClose={close} title={t("privacy.confirmTitle")}>
        <div className="space-y-4 text-sm text-text">
          <div className="flex gap-2.5 rounded-xl border border-danger/30 bg-danger/5 p-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="font-semibold text-danger">{t("privacy.confirmWhat")}</p>
              <p>{t("privacy.confirmList")}</p>
              <p className="font-semibold">{t("privacy.confirmForever")}</p>
              <p>{t("privacy.confirmDownload")}</p>
            </div>
          </div>
          <label className="block text-xs font-semibold text-text-muted">
            {t("privacy.typeName", { name: businessName })}
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              placeholder={businessName}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-sm text-text outline-none focus:border-danger focus:ring-2 focus:ring-danger/15"
            />
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-border text-danger" />
            {t("privacy.understand")}
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={remove.isPending} onClick={close}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" isLoading={remove.isPending} disabled={!nameMatches || !understood} onClick={() => remove.mutate()}>
              {t("privacy.deleteForever")}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
