import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Tabs } from "../../components/ui/Tabs";
import { ActivityLog } from "../../components/settings/ActivityLog";
import { useAuthStore } from "../../lib/auth-store";
import { allows } from "../../lib/org-api";
import { AttendanceTab } from "./AttendanceTab";
import { PayrollTab } from "./PayrollTab";
import { MyTeamTab } from "./MyTeamTab";
import { OtherStaffTab } from "./OtherStaffTab";
import { RolesTab } from "./RolesTab";
import { OrgTab } from "./OrgTab";

/**
 * People of the business. My Team = staff with a VoiceMunshi login (each with a
 * role); Other Staff = labour and others without one. Roles, departments and
 * designations are set up here, and the owner sees everyone's activity.
 */
export function StaffPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const role = useAuthStore((s) => s.user?.role);
  const access = useAuthStore((s) => s.user?.access);
  const boss = role === "OWNER" || role === "SUPER_ADMIN" || role === "MANAGER";
  const can = (m: Parameters<typeof allows>[1], a: Parameters<typeof allows>[2] = "view") => boss || allows(access, m, a);

  const tabs = [
    { key: "team", label: t("org.tabs.team"), show: can("team") },
    { key: "other", label: t("org.tabs.other"), show: can("staff") },
    { key: "roles", label: t("org.tabs.roles"), show: can("team") },
    { key: "org", label: t("org.tabs.org"), show: can("staff") },
    { key: "attendance", label: t("staff.staffPage.tabAttendance"), show: can("attendance") },
    { key: "payroll", label: t("staff.staffPage.tabPayroll"), show: can("payroll") },
    { key: "activity", label: t("org.tabs.activity"), show: can("team") },
  ].filter((x) => x.show);
  const requested = params.get("tab");
  const tab = tabs.find((x) => x.key === requested)?.key ?? tabs[0]?.key ?? "team";
  const setTab = (key: string) => setParams({ tab: key }, { replace: true });

  if (!tabs.length) return <p className="p-6 text-sm text-text-muted">{t("org.noAccess")}</p>;
  return (
    <div className="space-y-4">
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      {tab === "team" && <MyTeamTab canAdd={can("team", "create")} canEdit={can("team", "edit")} />}
      {tab === "other" && <OtherStaffTab canAdd={can("staff", "create")} canGiveAccess={can("team", "create")} />}
      {tab === "roles" && <RolesTab canEdit={boss || can("team", "edit")} />}
      {tab === "org" && <OrgTab canEdit={can("staff", "edit")} />}
      {tab === "attendance" && <AttendanceTab />}
      {tab === "payroll" && <PayrollTab />}
      {tab === "activity" && <ActivityLog />}
    </div>
  );
}
