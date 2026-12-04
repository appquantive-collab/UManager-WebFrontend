import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** One row for list controls; small screens scroll within the row. */
export function SearchToolbar({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return <div className="list-toolbar scrollbar-hide" role="group" aria-label={t("common.search")}>{children}</div>;
}
