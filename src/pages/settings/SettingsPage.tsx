import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Languages, MessageCircle } from "lucide-react";
import { InfoCard, InfoPoints, SettingsColumns } from "../../components/settings/SettingsLayout";
import clsx from "clsx";
import { Tabs } from "../../components/ui/Tabs";
import { updateProfile } from "../../lib/auth-api";
import { ApiError } from "../../lib/api";
import { showError, showSuccess } from "../../lib/toast";
import { useAuthStore } from "../../lib/auth-store";
import type { PreferredLanguage } from "../../lib/auth-store";
import { pickerLanguages } from "../../lib/i18n";
import { DisplaySettings } from "../../components/settings/DisplaySettings";
import { BillSettings, BusinessDetailsSettings, GstSettings } from "../../components/settings/BusinessDetailsSettings";
import { TeamSettings } from "../../components/settings/TeamSettings";
import { AppSetupCard } from "../../components/settings/AppSetupCard";
import { PlanSettings } from "../../components/settings/PlanSettings";
import { UsageSettings } from "../../components/settings/UsageSettings";
import { ActivityLog } from "../../components/settings/ActivityLog";
import { ProfileSettings } from "../../components/settings/ProfileSettings";
import { DocumentSigner } from "../../components/documents/DocumentSigner";
import { PrivacySettings } from "../../components/settings/PrivacySettings";

function LanguageSettings() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const updateUser = useAuthStore((state) => state.updateUser);
  const currentLanguage = useAuthStore((state) => state.user?.preferredLanguage) ?? "en";

  const mutation = useMutation({
    mutationFn: (preferredLanguage: PreferredLanguage) => updateProfile({ preferredLanguage }),
    onSuccess: (result) => {
      updateUser({ preferredLanguage: result.preferredLanguage });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      showSuccess(t("language.changedSuccess"));
    },
    onError: (err) => {
      showError(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    },
  });

  return (
    <SettingsColumns
      main={
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card">
      <div>
        <h3 className="text-sm font-semibold text-text">{t("language.label")}</h3>
        <p className="mt-1 text-xs text-text-muted">{t("settingsPage.languageDescription")}</p>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {pickerLanguages.map((lang) => (
          <button
            key={lang.code}
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(lang.code)}
            className={clsx(
              "flex items-center justify-between gap-2 rounded-xl border p-3.5 text-start outline-none transition-colors",
              "focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60",
              currentLanguage === lang.code
                ? "border-primary bg-primary-container text-primary"
                : "border-border text-text-muted hover:border-primary/30"
            )}
          >
            <span className="text-sm font-medium">{lang.label}</span>
            {currentLanguage === lang.code ? <Check size={16} className="shrink-0" /> : null}
          </button>
        ))}
      </div>
    </div>
      }
      side={
        <>
          <InfoCard icon={Languages} title={t("settingsSide.language.changesTitle")}>
            <InfoPoints items={[1, 2, 3].map((n) => t(`settingsSide.language.change${n}`))} />
          </InfoCard>
          <InfoCard icon={MessageCircle} title={t("settingsSide.language.speakTitle")}>
            <InfoPoints items={[1, 2].map((n) => t(`settingsSide.language.speak${n}`))} />
          </InfoCard>
        </>
      }
    />
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = useAuthStore((state) => state.user?.role);
  const isManager = role === "OWNER" || role === "MANAGER" || role === "SUPER_ADMIN";
  const TAB_KEYS = [
    "profile",
    ...(isManager ? ["business", "plan", "usage", "tax", "invoice", "team", "activity"] : []),
    "language",
    "display",
    "documents",
    "privacy",
  ];
  const requested = searchParams.get("tab") ?? TAB_KEYS[0];
  const tab = TAB_KEYS.includes(requested) ? requested : TAB_KEYS[0];
  const setTab = (key: string) => setSearchParams({ tab: key }, { replace: true });

  const tabs = [
    { key: "profile", label: t("settingsPage.tabs.profile") },
    { key: "business", label: t("settingsPage.tabs.business") },
    { key: "plan", label: t("settingsPage.tabs.plan") },
    { key: "usage", label: t("settingsPage.tabs.usage") },
    { key: "tax", label: t("settingsPage.tabs.tax") },
    { key: "invoice", label: t("settingsPage.tabs.invoice") },
    { key: "team", label: t("settingsPage.tabs.team") },
    { key: "activity", label: t("settingsPage.tabs.activity") },
    { key: "language", label: t("settingsPage.tabs.language") },
    { key: "display", label: t("settingsPage.tabs.display") },
    { key: "documents", label: t("signing.documents") },
    { key: "privacy", label: t("settingsPage.tabs.privacy") },
  ].filter((item) => TAB_KEYS.includes(item.key));

  return (
    <div className="min-w-0 space-y-6">
      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "business" && (
        <BusinessDetailsSettings extra={<AppSetupCard />} />
      )}
      {tab === "profile" && <ProfileSettings />}
      {tab === "language" && <LanguageSettings />}
      {tab === "display" && <DisplaySettings />}
      {tab === "tax" && <GstSettings />}
      {tab === "invoice" && <BillSettings />}
      {tab === "team" && <TeamSettings />}
      {tab === "activity" && <ActivityLog />}
      {tab === "plan" && <PlanSettings />}
      {tab === "usage" && <UsageSettings />}
      {tab === "documents" && <DocumentSigner />}
      {tab === "privacy" && <PrivacySettings />}
    </div>
  );
}
