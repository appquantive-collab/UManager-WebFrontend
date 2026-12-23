import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { BadgeCheck, Building2, Crown, Layers, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Field, ModalShell, inputClass } from "../../components/page/kit";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import {
  deleteDepartment,
  deleteDesignation,
  listDepartmentRows,
  listDesignationRows,
  listMembers,
  listRoles,
  saveDepartment,
  saveDesignation,
  type DepartmentRow,
  type DesignationRow,
} from "../../lib/org-api";

/** Departments (with a head) and designations (with a level and a default role), all editable. */
export function OrgTab({ canEdit }: { canEdit: boolean }) {
  const { t } = useTranslation();
  const departments = useQuery({ queryKey: ["org", "departments"], queryFn: listDepartmentRows });
  const designations = useQuery({ queryKey: ["org", "designations"], queryFn: listDesignationRows });
  const [dept, setDept] = useState<DepartmentRow | "new" | null>(null);
  const [desig, setDesig] = useState<DesignationRow | "new" | null>(null);

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-text">
              <Building2 size={18} className="text-primary" aria-hidden="true" />
              {t("org.departments.title")}
            </h2>
            <p className="text-sm text-text-muted">{t("org.departments.intro")}</p>
          </div>
          {canEdit ? (
            <Button size="sm" onClick={() => setDept("new")}>
              <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
              {t("org.departments.add")}
            </Button>
          ) : null}
        </div>
        {departments.isLoading ? <p className="text-sm text-text-muted">{t("common.loading")}</p> : null}
        {departments.data?.length === 0 ? <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-text-muted">{t("org.departments.empty")}</p> : null}
        <ul className="space-y-2">
          {(departments.data ?? []).map((d) => (
            <li key={d._id} className="flex items-start justify-between gap-3 rounded-2xl bg-surface p-4 shadow-elevation-1">
              <div className="min-w-0">
                <p className="font-semibold text-text">{d.name}</p>
                {d.description ? <p className="text-sm text-text-muted">{d.description}</p> : null}
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Users size={12} aria-hidden="true" />
                    {t("org.membersCount", { count: d.members })}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Crown size={12} aria-hidden="true" />
                    {d.headUserId ? t("org.departments.headName", { name: d.headUserId.name }) : t("org.departments.noHead")}
                  </span>
                </div>
              </div>
              {canEdit ? (
                <button type="button" aria-label={t("common.edit")} onClick={() => setDept(d)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-icon outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40">
                  <Pencil size={15} aria-hidden="true" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-text">
              <BadgeCheck size={18} className="text-primary" aria-hidden="true" />
              {t("org.designations.title")}
            </h2>
            <p className="text-sm text-text-muted">{t("org.designations.intro")}</p>
          </div>
          {canEdit ? (
            <Button size="sm" onClick={() => setDesig("new")}>
              <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
              {t("org.designations.add")}
            </Button>
          ) : null}
        </div>
        {designations.isLoading ? <p className="text-sm text-text-muted">{t("common.loading")}</p> : null}
        {designations.data?.length === 0 ? <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-text-muted">{t("org.designations.empty")}</p> : null}
        <ul className="space-y-2">
          {(designations.data ?? []).map((d) => (
            <li key={d._id} className="flex items-start justify-between gap-3 rounded-2xl bg-surface p-4 shadow-elevation-1">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-text">
                  {d.title}
                  {d.level ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-text-muted">
                      <Layers size={11} aria-hidden="true" />
                      {t("org.designations.levelN", { level: d.level })}
                    </span>
                  ) : null}
                </p>
                {d.description ? <p className="text-sm text-text-muted">{d.description}</p> : null}
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-muted">
                  <span>{t("org.membersCount", { count: d.members })}</span>
                  {d.departmentId ? <span>{d.departmentId.name}</span> : null}
                  {d.defaultAccessRoleId ? <span>{t("org.designations.defaultRoleName", { name: d.defaultAccessRoleId.name })}</span> : null}
                </div>
              </div>
              {canEdit ? (
                <button type="button" aria-label={t("common.edit")} onClick={() => setDesig(d)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-icon outline-none hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary/40">
                  <Pencil size={15} aria-hidden="true" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {dept ? <DepartmentModal row={dept === "new" ? undefined : dept} onClose={() => setDept(null)} /> : null}
      {desig ? <DesignationModal row={desig === "new" ? undefined : desig} onClose={() => setDesig(null)} /> : null}
    </div>
  );
}

function useDone(onClose: () => void) {
  const qc = useQueryClient();
  return (msg: string) => {
    void qc.invalidateQueries({ queryKey: ["org"] });
    void qc.invalidateQueries({ queryKey: ["team"] });
    void qc.invalidateQueries({ queryKey: ["staff"] });
    showSuccess(msg);
    onClose();
  };
}

function DeleteFooter({ onDelete, pending, warning }: { onDelete: () => void; pending: boolean; warning: string }) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-danger">{warning}</span>
      <Button size="sm" variant="danger" isLoading={pending} onClick={onDelete}>
        {t("common.delete")}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
        {t("common.cancel")}
      </Button>
    </div>
  ) : (
    <Button size="sm" variant="ghost" className="text-danger" onClick={() => setConfirm(true)}>
      <Trash2 size={14} aria-hidden="true" />
      {t("common.delete")}
    </Button>
  );
}

function DepartmentModal({ row, onClose }: { row?: DepartmentRow; onClose: () => void }) {
  const { t } = useTranslation();
  const people = useQuery({ queryKey: ["team"], queryFn: listMembers });
  const [name, setName] = useState(row?.name ?? "");
  const [description, setDescription] = useState(row?.description ?? "");
  const [head, setHead] = useState(row?.headUserId?._id ?? "");
  const done = useDone(onClose);
  const save = useMutation({
    mutationFn: () => saveDepartment({ name: name.trim(), description: description.trim(), headUserId: head || null }, row?._id),
    onSuccess: () => done(t("org.saved")),
    onError: (err) => showError(errorMessage(err, t)),
  });
  const remove = useMutation({
    mutationFn: () => deleteDepartment(row!._id),
    onSuccess: () => done(t("org.deleted")),
    onError: (err) => showError(errorMessage(err, t)),
  });
  return (
    <ModalShell
      open
      onClose={onClose}
      title={row ? row.name : t("org.departments.add")}
      closeLabel={t("common.close")}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          {row ? <DeleteFooter onDelete={() => remove.mutate()} pending={remove.isPending} warning={t("org.departments.deleteWarn")} /> : <span />}
          <div className="flex gap-3">
            <Button variant="ghost" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button disabled={!name.trim()} isLoading={save.isPending} onClick={() => save.mutate()}>
              {t("common.save")}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4">
        <Field label={t("org.fields.name")} htmlFor="d-name">
          <input id="d-name" className={inputClass} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={t("org.departments.placeholder")} />
        </Field>
        <Field label={t("org.fields.description")} htmlFor="d-desc">
          <input id="d-desc" className={inputClass} value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label={t("org.fields.head")} hint={t("org.departments.headHint")} htmlFor="d-head">
          <select id="d-head" className={inputClass} value={head} onChange={(e) => setHead(e.target.value)}>
            <option value="">{t("org.none")}</option>
            {(people.data ?? [])
              .filter((p) => p.isActive)
              .map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
          </select>
        </Field>
      </div>
    </ModalShell>
  );
}

function DesignationModal({ row, onClose }: { row?: DesignationRow; onClose: () => void }) {
  const { t } = useTranslation();
  const departments = useQuery({ queryKey: ["org", "departments"], queryFn: listDepartmentRows });
  const roles = useQuery({ queryKey: ["org", "roles"], queryFn: listRoles });
  const [title, setTitle] = useState(row?.title ?? "");
  const [description, setDescription] = useState(row?.description ?? "");
  const [level, setLevel] = useState(row?.level ? String(row.level) : "");
  const [departmentId, setDepartmentId] = useState(row?.departmentId?._id ?? "");
  const [roleId, setRoleId] = useState(row?.defaultAccessRoleId?._id ?? "");
  const done = useDone(onClose);
  const save = useMutation({
    mutationFn: () =>
      saveDesignation(
        { title: title.trim(), description: description.trim(), level: level ? Number(level) : null, departmentId: departmentId || null, defaultAccessRoleId: roleId || null },
        row?._id
      ),
    onSuccess: () => done(t("org.saved")),
    onError: (err) => showError(errorMessage(err, t)),
  });
  const remove = useMutation({
    mutationFn: () => deleteDesignation(row!._id),
    onSuccess: () => done(t("org.deleted")),
    onError: (err) => showError(errorMessage(err, t)),
  });
  return (
    <ModalShell
      open
      onClose={onClose}
      title={row ? row.title : t("org.designations.add")}
      closeLabel={t("common.close")}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          {row ? <DeleteFooter onDelete={() => remove.mutate()} pending={remove.isPending} warning={t("org.designations.deleteWarn")} /> : <span />}
          <div className="flex gap-3">
            <Button variant="ghost" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button disabled={!title.trim()} isLoading={save.isPending} onClick={() => save.mutate()}>
              {t("common.save")}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("org.fields.title")} htmlFor="g-title">
          <input id="g-title" className={inputClass} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder={t("org.designations.placeholder")} />
        </Field>
        <Field label={t("org.fields.level")} hint={t("org.designations.levelHint")} htmlFor="g-level">
          <select id="g-level" className={inputClass} value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">{t("org.none")}</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {t("org.designations.levelN", { level: n })}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("org.fields.department")} htmlFor="g-dept">
          <select id="g-dept" className={inputClass} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">{t("org.none")}</option>
            {(departments.data ?? []).map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("org.fields.defaultRole")} hint={t("org.designations.defaultRoleHint")} htmlFor="g-role">
          <select id="g-role" className={inputClass} value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            <option value="">{t("org.none")}</option>
            {(roles.data?.roles ?? []).map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label={t("org.fields.description")} htmlFor="g-desc">
            <input id="g-desc" className={inputClass} value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />
          </Field>
        </div>
      </div>
    </ModalShell>
  );
}
