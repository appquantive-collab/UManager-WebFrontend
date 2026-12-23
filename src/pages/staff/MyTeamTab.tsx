import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Building2, CornerLeftUp, KeyRound, ShieldCheck, UserPlus, Users } from "lucide-react";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchInput } from "../../components/ui/SearchInput";
import { Field, ModalShell, StatusPill, inputClass } from "../../components/page/kit";
import { useAuthStore } from "../../lib/auth-store";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import type { StaffMember } from "../../lib/staff-api";
import {
  ACTIONS,
  MODULES,
  addMember,
  listDepartmentRows,
  listDesignationRows,
  listMembers,
  listRoles,
  removeAccess,
  updateMember,
  type Member,
  type MemberInput,
  type Permissions,
} from "../../lib/org-api";

const LEGACY = ["MANAGER", "SALESMAN", "WAREHOUSE_STAFF"] as const;
const isOwnerRole = (role?: string) => role === "OWNER" || role === "SUPER_ADMIN";

/** "Billing: view, add · Customers: view" — what a role lets someone do, in one line. */
export function PermissionSummary({ permissions }: { permissions: Permissions }) {
  const { t } = useTranslation();
  const parts = MODULES.filter((m) => permissions[m]?.length).map((m) => {
    const acts = ACTIONS.filter((a) => permissions[m]?.includes(a));
    return `${t(`org.module.${m}`)}: ${acts.length === ACTIONS.length ? t("org.action.all") : acts.map((a) => t(`org.action.${a}`)).join(", ")}`;
  });
  return <p className="text-xs leading-5 text-text-muted">{parts.length ? parts.join(" · ") : t("org.roles.nothing")}</p>;
}

export function roleLabel(member: Pick<Member, "role" | "accessRoleName">, t: (k: string) => string) {
  if (member.role === "MEMBER") return member.accessRoleName ?? t("org.team.noRole");
  if (isOwnerRole(member.role)) return t("team.role.OWNER");
  return t(`team.role.${member.role}`);
}

export function MyTeamTab({ canAdd, canEdit }: { canAdd: boolean; canEdit: boolean }) {
  const { t } = useTranslation();
  const me = useAuthStore((s) => s.user);
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("all");
  const [open, setOpen] = useState<Member | "new" | null>(null);
  const members = useQuery({ queryKey: ["team"], queryFn: listMembers });
  const departments = useQuery({ queryKey: ["org", "departments"], queryFn: listDepartmentRows });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (members.data ?? [])
      .filter((m) => (dept === "all" ? true : dept === "none" ? !m.department : m.department?._id === dept))
      .filter((m) => !q || m.name.toLowerCase().includes(q) || (m.phone ?? "").includes(q) || (m.accessRoleName ?? "").toLowerCase().includes(q) || (m.designation?.title ?? "").toLowerCase().includes(q))
      .sort((a, b) => Number(isOwnerRole(b.role)) - Number(isOwnerRole(a.role)) || (a.designation?.level ?? 99) - (b.designation?.level ?? 99) || a.name.localeCompare(b.name));
  }, [members.data, search, dept]);

  const active = (members.data ?? []).filter((m) => m.isActive).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-text-muted">{t("org.team.intro", { count: active })}</p>
        {canAdd ? (
          <Button size="sm" onClick={() => setOpen("new")}>
            <UserPlus size={15} aria-hidden="true" />
            {t("org.team.giveAccess")}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-surface p-3 shadow-elevation-1 sm:flex-row sm:items-center">
        <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("org.team.search")} />
        <select aria-label={t("org.fields.department")} value={dept} onChange={(e) => setDept(e.target.value)} className={`${inputClass} sm:w-56`}>
          <option value="all">{t("org.team.allDepartments")}</option>
          {(departments.data ?? []).map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
          <option value="none">{t("org.team.noDepartment")}</option>
        </select>
      </div>

      {members.isLoading ? (
        <p className="p-6 text-sm text-text-muted">{t("common.loading")}</p>
      ) : rows.length === 0 ? (
        <EmptyState icon={Users} title={t("org.team.empty")} description={t("org.team.emptyBody")} />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {rows.map((m) => {
            const locked = isOwnerRole(m.role) || m._id === me?.userId || !canEdit;
            return (
              <li key={m._id}>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => setOpen(m)}
                  className="flex h-full w-full items-start gap-4 rounded-2xl bg-surface p-4 text-start shadow-elevation-1 outline-none transition-shadow enabled:hover:shadow-elevation-2 focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-default sm:p-5"
                >
                  <Avatar name={m.name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-text">{m.name}</span>
                      {m._id === me?.userId ? <span className="text-xs text-text-muted">({t("team.you")})</span> : null}
                      {!m.isActive ? <StatusPill tone="neutral">{t("team.off")}</StatusPill> : null}
                    </div>
                    <p className="mt-0.5 text-sm text-text-muted">
                      {[m.designation?.title, m.department?.name].filter(Boolean).join(" · ") || t("org.team.noDesignation")}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                        <ShieldCheck size={12} aria-hidden="true" />
                        {roleLabel(m, t)}
                      </span>
                      {m.reportsTo ? (
                        <span className="inline-flex items-center gap-1">
                          <CornerLeftUp size={12} aria-hidden="true" />
                          {t("org.team.reportsToName", { name: m.reportsTo.name })}
                        </span>
                      ) : null}
                      {m.phone ? <span>{m.phone}</span> : m.email ? <span className="truncate">{m.email}</span> : null}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {open ? <MemberModal member={open === "new" ? undefined : open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

/** Give someone a login (new person or from Other Staff), or change an existing login. */
export function MemberModal({ member, fromStaff, onClose }: { member?: Member; fromStaff?: StaffMember; onClose: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const me = useAuthStore((s) => s.user);
  const editing = Boolean(member);
  const roles = useQuery({ queryKey: ["org", "roles"], queryFn: listRoles });
  const designations = useQuery({ queryKey: ["org", "designations"], queryFn: listDesignationRows });
  const departments = useQuery({ queryKey: ["org", "departments"], queryFn: listDepartmentRows });
  const people = useQuery({ queryKey: ["team"], queryFn: listMembers });

  const initialRole = member ? (member.role === "MEMBER" ? `r:${member.accessRoleId ?? ""}` : `l:${member.role}`) : "";
  const [name, setName] = useState(member?.name ?? fromStaff?.name ?? "");
  const [phone, setPhone] = useState(fromStaff?.phone ?? "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleKey, setRoleKey] = useState(initialRole);
  const [designationId, setDesignationId] = useState(member?.designation?._id ?? fromStaff?.designationId?._id ?? "");
  const [departmentId, setDepartmentId] = useState(member?.department?._id ?? fromStaff?.departmentId?._id ?? "");
  const [reportsTo, setReportsTo] = useState(member?.reportsTo?._id ?? fromStaff?.reportsTo?._id ?? "");
  const [isActive, setIsActive] = useState(member?.isActive ?? true);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const customRoles = roles.data?.roles ?? [];
  // Picking a designation suggests its default role (until a role is chosen by hand).
  const designationDefault = designations.data?.find((d) => d._id === designationId)?.defaultAccessRoleId?._id;
  const effectiveRole = roleKey || (designationDefault ? `r:${designationDefault}` : customRoles[0] ? `r:${customRoles[0]._id}` : "l:SALESMAN");
  const chosenRole = effectiveRole.startsWith("r:") ? customRoles.find((r) => `r:${r._id}` === effectiveRole) : undefined;

  const done = (message: string) => {
    void qc.invalidateQueries({ queryKey: ["team"] });
    void qc.invalidateQueries({ queryKey: ["staff"] });
    void qc.invalidateQueries({ queryKey: ["org"] });
    showSuccess(message);
    onClose();
  };

  const save = useMutation({
    mutationFn: async () => {
      const role = effectiveRole.startsWith("l:") ? { role: effectiveRole.slice(2) as MemberInput["role"] } : { accessRoleId: effectiveRole.slice(2) };
      const place = { designationId: designationId || null, departmentId: departmentId || null, reportsTo: reportsTo || null };
      if (member) {
        const roleChanged = effectiveRole !== initialRole;
        return updateMember(member._id, {
          name: name.trim(),
          ...(roleChanged ? role : {}),
          ...place,
          ...(isActive !== member.isActive ? { isActive } : {}),
          ...(password ? { password } : {}),
        });
      }
      return addMember({
        name: name.trim(),
        ...role,
        ...place,
        ...(fromStaff ? { staffId: fromStaff._id } : {}),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        password: password || undefined,
      });
    },
    onSuccess: (m) => done(member ? t("team.saved") : t("org.team.added", { name: m.name })),
    onError: (err) => showError(errorMessage(err, t)),
  });

  const remove = useMutation({
    mutationFn: () => removeAccess(member!._id),
    onSuccess: () => done(t("org.team.removed", { name: member!.name })),
    onError: (err) => showError(errorMessage(err, t)),
  });

  const phoneOk = /^\d{10}$/.test(phone.trim());
  const emailOk = /\S+@\S+\.\S+/.test(email.trim()) && password.length >= 8;
  const valid = name.trim() !== "" && (editing || ((phoneOk || emailOk) && (phone.trim() === "" || phoneOk))) && (!password || password.length >= 8);
  const canPickManager = isOwnerRole(me?.role);

  return (
    <ModalShell
      open
      onClose={onClose}
      title={editing ? member!.name : fromStaff ? t("org.team.giveAccessTo", { name: fromStaff.name }) : t("org.team.giveAccess")}
      subtitle={editing ? t("org.team.editSub") : t("org.team.addSub")}
      closeLabel={t("common.close")}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          {editing ? (
            confirmRemove ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-danger">{t("org.team.removeConfirm")}</span>
                <Button size="sm" variant="danger" isLoading={remove.isPending} onClick={() => remove.mutate()}>
                  {t("org.team.removeYes")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmRemove(false)}>
                  {t("common.cancel")}
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="ghost" className="text-danger" onClick={() => setConfirmRemove(true)}>
                {t("org.team.remove")}
              </Button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-3">
            <Button variant="ghost" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button disabled={!valid} isLoading={save.isPending} onClick={() => save.mutate()}>
              {editing ? t("common.save") : t("org.team.giveAccess")}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("org.fields.name")} htmlFor="m-name">
          <input id="m-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        </Field>
        {!editing ? (
          <Field label={t("org.fields.mobile")} hint={t("org.team.mobileHint")} htmlFor="m-phone">
            <input id="m-phone" className={inputClass} inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} />
          </Field>
        ) : (
          <Field label={t("org.fields.newPassword")} hint={t("org.team.passwordHint")} htmlFor="m-pass">
            <input id="m-pass" type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        )}
        {!editing && !phoneOk ? (
          <>
            <Field label={t("org.fields.email")} htmlFor="m-email">
              <input id="m-email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label={t("org.fields.password")} hint={t("org.team.passwordHint")} htmlFor="m-pw">
              <input id="m-pw" type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          </>
        ) : null}

        <div className="sm:col-span-2">
          <Field label={t("org.fields.role")} hint={customRoles.length ? undefined : t("org.team.noRolesHint")} htmlFor="m-role">
            <select id="m-role" className={inputClass} value={effectiveRole} onChange={(e) => setRoleKey(e.target.value)}>
              {customRoles.length ? (
                <optgroup label={t("org.team.yourRoles")}>
                  {customRoles.map((r) => (
                    <option key={r._id} value={`r:${r._id}`}>
                      {r.name}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              <optgroup label={t("org.team.fixedRoles")}>
                {LEGACY.filter((r) => r !== "MANAGER" || canPickManager || member?.role === "MANAGER").map((r) => (
                  <option key={r} value={`l:${r}`}>
                    {t(`team.role.${r}`)}
                  </option>
                ))}
              </optgroup>
            </select>
          </Field>
          <div className="mt-2 rounded-xl bg-surface-muted px-3 py-2">
            {chosenRole ? (
              <>
                <PermissionSummary permissions={chosenRole.permissions} />
                <p className="mt-1 text-xs text-text-muted">
                  {chosenRole.approvalLimit === null ? t("org.roles.noLimit") : t("org.roles.limitShort", { amount: chosenRole.approvalLimit.toLocaleString("en-IN") })}
                </p>
              </>
            ) : effectiveRole.startsWith("l:") ? (
              <p className="text-xs text-text-muted">{t(`team.can.${effectiveRole.slice(2)}`)}</p>
            ) : null}
          </div>
        </div>

        <Field label={t("org.fields.designation")} htmlFor="m-desig">
          <select id="m-desig" className={inputClass} value={designationId} onChange={(e) => setDesignationId(e.target.value)}>
            <option value="">{t("org.none")}</option>
            {(designations.data ?? []).map((d) => (
              <option key={d._id} value={d._id}>
                {d.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("org.fields.department")} htmlFor="m-dept">
          <select id="m-dept" className={inputClass} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">{t("org.none")}</option>
            {(departments.data ?? []).map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label={t("org.fields.reportsTo")} hint={t("org.team.reportsToHint")} htmlFor="m-boss">
            <select id="m-boss" className={inputClass} value={reportsTo} onChange={(e) => setReportsTo(e.target.value)}>
              <option value="">{t("org.team.reportsToNone")}</option>
              {(people.data ?? [])
                .filter((p) => p.isActive && p._id !== member?._id)
                .map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} — {roleLabel(p, t)}
                  </option>
                ))}
            </select>
          </Field>
        </div>
        {editing ? (
          <label className="flex items-center gap-3 sm:col-span-2">
            <input type="checkbox" className="h-5 w-5 accent-[var(--color-primary)]" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <span className="text-sm text-text">
              <KeyRound size={14} className="me-1 inline" aria-hidden="true" />
              {t("org.team.loginOn")}
            </span>
          </label>
        ) : null}
        {fromStaff ? (
          <p className="flex items-center gap-2 text-xs text-text-muted sm:col-span-2">
            <Building2 size={13} aria-hidden="true" />
            {t("org.team.fromStaffHint")}
          </p>
        ) : null}
      </div>
    </ModalShell>
  );
}
