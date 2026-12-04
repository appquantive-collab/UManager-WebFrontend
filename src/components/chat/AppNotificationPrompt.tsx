import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BellRing, X } from "lucide-react";
import { enablePush, pushState } from "../../lib/push";
import { showError, showSuccess } from "../../lib/toast";

const APP_KEY = "voicemunshi.androidApp";
const LATER_KEY = "voicemunshi.notifyPrompt.laterAt";
const LATER_MS = 3 * 24 * 60 * 60 * 1000;

/** Opened from the VoiceMunshi Android app (it launches the site with an android-app:// referrer). */
export function isAndroidApp(): boolean {
  try {
    if (document.referrer.startsWith("android-app://com.voicemunshi.app")) localStorage.setItem(APP_KEY, "1");
    return localStorage.getItem(APP_KEY) === "1";
  } catch {
    return document.referrer.startsWith("android-app://");
  }
}

/**
 * In the Android app, ask once (then every few days if "Later") to allow
 * notifications, so chat messages ring the phone like any other app.
 */
export function AppNotificationPrompt() {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isAndroidApp() || pushState() !== "default") return;
    let later = 0;
    try {
      later = Number(localStorage.getItem(LATER_KEY) ?? 0);
    } catch {
      // ignore
    }
    if (Date.now() - later < LATER_MS) return;
    // Let the app settle first.
    const timer = setTimeout(() => setShow(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  if (!show) return null;

  const close = () => {
    try {
      localStorage.setItem(LATER_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    setShow(false);
  };

  const allow = async () => {
    setBusy(true);
    const result = await enablePush();
    setBusy(false);
    setShow(false);
    if (result === "granted") showSuccess(t("chat.push.on"));
    else if (result === "denied") showError(t("chat.push.denied"));
  };

  return (
    <div className="fixed inset-x-3 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-[110] mx-auto max-w-md rounded-2xl border border-border bg-surface p-4 shadow-elevation-3 motion-safe:animate-[sheet-up_250ms_ease-out]" role="dialog" aria-labelledby="notify-title">
      <button type="button" onClick={close} aria-label={t("appNotify.later")} className="absolute right-2 top-2 rounded-full p-1.5 text-icon hover:bg-surface-muted">
        <X size={16} aria-hidden="true" />
      </button>
      <div className="flex items-start gap-3 pr-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
          <BellRing size={22} aria-hidden="true" />
        </span>
        <div>
          <p id="notify-title" className="text-sm font-bold text-text">
            {t("appNotify.title")}
          </p>
          <p className="mt-0.5 text-sm text-text-muted">{t("appNotify.body")}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={close} className="h-10 flex-1 rounded-xl border border-border text-sm font-semibold text-text hover:bg-surface-muted">
          {t("appNotify.later")}
        </button>
        <button type="button" onClick={() => void allow()} disabled={busy} className="h-10 flex-1 rounded-xl bg-brand-gradient text-sm font-semibold text-white shadow-brand disabled:opacity-60">
          {t("appNotify.allow")}
        </button>
      </div>
    </div>
  );
}
