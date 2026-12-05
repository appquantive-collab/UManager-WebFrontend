import { LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

export function SessionChecking() {
  const { t } = useTranslation();
  return <div className="flex min-h-dvh items-center justify-center gap-3 bg-background text-sm text-text-muted" role="status"><LoaderCircle size={20} className="animate-spin" aria-hidden="true" />{t("common.loading")}</div>;
}
