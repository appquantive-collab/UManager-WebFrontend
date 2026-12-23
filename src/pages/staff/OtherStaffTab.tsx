import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Building2, KeyRound, Phone, Plus, UserCog } from "lucide-react";
import { usePaged } from "../../components/ui/Paged";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/SearchInput";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { listStaff, type StaffMember } from "../../lib/staff-api";
import { initialParam } from "../../lib/url-params";
import { MemberModal } from "./MyTeamTab";

/** Labour, helpers and anyone else without a VoiceMunshi login: attendance and salary only. */
export function OtherStaffTab({ canAdd, canGiveAccess }: { canAdd: boolean; canGiveAccess: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState(() => initialParam("q"));
  const [filter, setFilter] = useState("all");
  const [giveTo, setGiveTo] = useState<StaffMember | null>(null);

  const filters = [
    { key: "all", label: t("staff.staffPage.filterAll") },
    { key: "active", label: t("staff.staffPage.filterActive") },
    { key: "suspended", label: t("staff.staffPage.filterSuspended") },
  ];

  const staffQuery = useQuery({ queryKey: ["staff", "other"], queryFn: () => listStaff("other") });
  const staff = useMemo(() => staffQuery.data ?? [], [staffQuery.data]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return staff.filter((member) => {
      const matchesFilter = filter === "all" || (filter === "active" && member.isActive) || (filter === "suspended" && !member.isActive);
      const matchesSearch = !query || member.name.toLowerCase().includes(query) || (member.phone ?? "").includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [staff, search, filter]);

  const paged = usePaged(filtered, { resetKey: filtered.length });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-text-muted">{t("org.other.intro")}</p>
        {canAdd ? (
          <Button size="sm" onClick={() => navigate("/app/staff/new")}>
            <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
            {t("staff.staffPage.addStaff")}
          </Button>
        ) : null}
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
          title={t("org.other.empty")}
          description={t("org.other.emptyBody")}
          action={canAdd ? <Button onClick={() => navigate("/app/staff/new")}>{t("staff.staffPage.addStaff")}</Button> : undefined}
        />
      ) : (
        <div className="space-y-3">
          {paged.visible.map((member) => (
            <div key={member._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-4 shadow-elevation-1 sm:p-5">
              <button
                type="button"
                disabled={!canAdd}
                onClick={() => navigate(`/app/staff/${member._id}/edit`)}
                className="flex min-w-0 flex-1 items-center gap-4 rounded-xl text-start outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-default"
              >
                <Avatar name={member.name} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-text">{member.name}</span>
                    {!member.isActive ? <Badge tone="danger">{t("staff.staffPage.suspended")}</Badge> : null}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
                    {member.phone ? (
                      <span className="flex items-center gap-1.5">
                        <Phone size={13} aria-hidden="true" />
                        {member.phone}
                      </span>
                    ) : null}
                    {member.designationId ? <span className="font-medium text-text">{member.designationId.title}</span> : null}
                    {member.departmentId ? (
                      <span className="flex items-center gap-1.5">
                        <Building2 size={13} aria-hidden="true" />
                        {member.departmentId.name}
                      </span>
                    ) : null}
                    <span>{member.payType === "salary" ? t("staff.staffPage.salaried") : t("staff.staffPage.dailyWage")}</span>
                  </div>
                </div>
              </button>
              {canGiveAccess && member.isActive ? (
                <Button size="sm" variant="secondary" onClick={() => setGiveTo(member)}>
                  <KeyRound size={14} aria-hidden="true" />
                  {t("org.team.giveAccess")}
                </Button>
              ) : null}
            </div>
          ))}
          {paged.footer}
        </div>
      )}
      {giveTo ? <MemberModal fromStaff={giveTo} onClose={() => setGiveTo(null)} /> : null}
    </div>
  );
}
