import { useMemo, useState } from "react";
import { usePaged } from "../../components/ui/Paged";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Building2, Phone, Plus, ShieldCheck, UserCog } from "lucide-react";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/SearchInput";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Tabs } from "../../components/ui/Tabs";
import { listStaff, type StaffMember } from "../../lib/staff-api";
import { AttendanceTab } from "./AttendanceTab";
import { PayrollTab } from "./PayrollTab";
import { initialParam } from "../../lib/url-params";

const roleLabelKey: Record<StaffMember["role"], string> = {
  MANAGER: "staff.roles.manager",
  SALESMAN: "staff.roles.salesman",
  WAREHOUSE_STAFF: "staff.roles.warehouseStaff",
};

function TeamTab() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState(() => initialParam("q"));
  const [filter, setFilter] = useState("all");

  const filters = [
    { key: "all", label: t("staff.staffPage.filterAll") },
    { key: "active", label: t("staff.staffPage.filterActive") },
    { key: "suspended", label: t("staff.staffPage.filterSuspended") },
  ];

  const staffQuery = useQuery({ queryKey: ["staff"], queryFn: listStaff });
  const staff = useMemo(() => staffQuery.data ?? [], [staffQuery.data]);

  const filtered = useMemo(() => {
    return staff.filter((member) => {
      const matchesFilter =
        filter === "all" || (filter === "active" && member.isActive) || (filter === "suspended" && !member.isActive);
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query || member.name.toLowerCase().includes(query) || (member.phone ?? "").includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [staff, search, filter]);

  const staffPaged = usePaged(filtered, { resetKey: filtered.length });
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => navigate("/app/staff/new")}>
          <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
          {t("staff.staffPage.addStaff")}
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-surface p-3 shadow-elevation-1 sm:flex-row sm:items-center">
        <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("staff.staffPage.searchPlaceholder")} />
        <SegmentedControl segments={filters} active={filter} onChange={setFilter} className="w-full sm:w-auto" />
      </div>

      {staffQuery.isLoading ? (
        <p className="p-6 text-sm text-text-muted">{t("staff.staffPage.loadingStaff")}</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={UserCog}
          title={t("staff.staffPage.noStaffFound")}
          description={t("staff.staffPage.noStaffFoundDescription")}
          action={<Button onClick={() => navigate("/app/staff/new")}>{t("staff.staffPage.addStaff")}</Button>}
        />
      ) : (
        <div className="space-y-3">
          {staffPaged.visible.map((member) => (
            <button
              key={member._id}
              type="button"
              onClick={() => navigate(`/app/staff/${member._id}/edit`)}
              className="flex w-full items-center justify-between rounded-2xl bg-surface p-5 text-start shadow-elevation-1 outline-none transition-shadow hover:shadow-elevation-2 focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <div className="flex items-center gap-4">
                <Avatar name={member.name} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-text">{member.name}</span>
                    <Badge tone={member.isActive ? "success" : "danger"}>
                      {member.isActive ? t("staff.staffPage.active") : t("staff.staffPage.suspended")}
                    </Badge>
                  </div>
                  {member.phone ? (
                    <div className="mt-1 flex items-center gap-1.5 text-sm text-text-muted">
                      <Phone size={13} />
                      {member.phone}
                    </div>
                  ) : null}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck size={13} />
                      {t(roleLabelKey[member.role])}
                    </span>
                    {member.departmentId ? (
                      <span className="flex items-center gap-1.5">
                        <Building2 size={13} />
                        {member.departmentId.name}
                      </span>
                    ) : null}
                    {member.designationId ? <span>{member.designationId.title}</span> : null}
                    <span>{member.payType === "salary" ? t("staff.staffPage.salaried") : t("staff.staffPage.dailyWage")}</span>
                  </div>
                </div>
              </div>
            </button>
          ))}
          {staffPaged.footer}
        </div>
      )}
    </div>
  );
}

export function StaffPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState("team");

  const tabs = [
    { key: "team", label: t("staff.staffPage.tabTeam") },
    { key: "attendance", label: t("staff.staffPage.tabAttendance") },
    { key: "payroll", label: t("staff.staffPage.tabPayroll") },
  ];

  return (
    <div className="space-y-4">
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      {tab === "team" && <TeamTab />}
      {tab === "attendance" && <AttendanceTab />}
      {tab === "payroll" && <PayrollTab />}
    </div>
  );
}
