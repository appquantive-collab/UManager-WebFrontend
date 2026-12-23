import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Field, ModalShell, inputClass } from "../../components/page/kit";
import { errorMessage } from "../../lib/api-errors";
import { showError, showSuccess } from "../../lib/toast";
import {
  ACTIONS,
  MODULES,
  createRole,
  deleteRole,
  listRoles,
  updateRole,
  type AccessRole,
  type Action,
  type Module,
  type Permissions,
  type RoleTemplate,
  TEAM_CHAT_SCOPES,
  type TeamChatScope,
} from "../../lib/org-api";
import { PermissionSummary } from "./MyTeamTab";

/** The owner's own roles (HR, Billing, Purchase…): what each can open, module by module. */
export function RolesTab({ canEdit }: { canEdit: boolean }) {
  const { t } = useTranslation();
  const roles = useQuery({ queryKey: ["org", "roles"], queryFn: listRoles });
  const [open, setOpen] = useState<AccessRole | "new" | null>(null);
  const list = roles.data?.roles ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-text-muted">{t("org.roles.intro")}</p>
        {canEdit ? (
          <Button size="sm" onClick={() => setOpen("new")}>
            <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
            {t("org.roles.new")}
          </Button>
        ) : null}
      </div>

      {roles.isLoading ? (
        <p className="p-6 text-sm text-text-muted">{t("common.loading")}</p>
      ) : list.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={t("org.roles.empty")}
          description={t("org.roles.emptyBody")}
          action={canEdit ? <Button onClick={() => setOpen("new")}>{t("org.roles.new")}</Button> : undefined}
        />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {list.map((r) => (
            <li key={r._id}>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setOpen(r)}
                className="flex h-full w-full flex-col gap-2 rounded-2xl bg-surface p-4 text-start shadow-elevation-1 outline-none transition-shadow enabled:hover:shadow-elevation-2 focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-default sm:p-5"
              >
                <div className="flex w-full items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-semibold text-text">
                      <ShieldCheck size={16} className="text-primary" aria-hidden="true" />
                      {r.name}
                    </p>
                    {r.description ? <p className="mt-0.5 text-sm text-text-muted">{r.description}</p> : null}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-text-muted">
                    <Users size={12} aria-hidden="true" />
                    {r.members}
                  </span>
                </div>
                <PermissionSummary permissions={r.permissions} />
                <p className="text-xs font-medium text-text">
                  {r.approvalLimit === null ? t("org.roles.noLimit") : t("org.roles.limitShort", { amount: r.approvalLimit.toLocaleString("en-IN") })}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open ? <RoleModal role={open === "new" ? undefined : open} templates={roles.data?.templates ?? []} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

function RoleModal({ role, templates, onClose }: { role?: AccessRole; templates: RoleTemplate[]; onClose: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [limit, setLimit] = useState(role?.approvalLimit === null || role?.approvalLimit === undefined ? "" : String(role.approvalLimit));
  const [perms, setPerms] = useState<Permissions>(role?.permissions ?? { teamchat: ["view", "create"] });
  const [scope, setScope] = useState<TeamChatScope>(role?.teamChatScope ?? "everyone");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const has = (m: Module, a: Action) => Boolean(perms[m]?.includes(a));
  const toggle = (m: Module, a: Action) =>
    setPerms((p) => {
      const cur = new Set(p[m] ?? []);
      if (cur.has(a)) {
        cur.delete(a);
        // No viewing means nothing else either.
        if (a === "view") cur.clear();
      } else {
        cur.add(a);
        cur.add("view");
      }
      return { ...p, [m]: ACTIONS.filter((x) => cur.has(x)) };
    });
  const toggleRow = (m: Module) => setPerms((p) => ({ ...p, [m]: (p[m]?.length ?? 0) === ACTIONS.length ? [] : [...ACTIONS] }));

  const applyTemplate = (key: string) => {
    const tpl = templates.find((x) => x.key === key);
    if (!tpl) return;
    setName((n) => n || t(`org.template.${tpl.key}.name`, { defaultValue: tpl.name }));
    setDescription((d) => d || t(`org.template.${tpl.key}.description`, { defaultValue: tpl.description }));
    setPerms(tpl.permissions);
    setLimit(tpl.approvalLimit === null ? "" : String(tpl.approvalLimit));
  };

  const done = (msg: string) => {
    void qc.invalidateQueries({ queryKey: ["org"] });
    void qc.invalidateQueries({ queryKey: ["team"] });
    showSuccess(msg);
    onClose();
  };
  const save = useMutation({
    mutationFn: () => {
      const input = { name: name.trim(), description: description.trim(), permissions: perms, approvalLimit: limit.trim() === "" ? null : Math.max(0, Number(limit)), teamChatScope: scope };
      return role ? updateRole(role._id, input) : createRole(input);
    },
    onSuccess: () => done(t("org.roles.saved")),
    onError: (err) => showError(errorMessage(err, t)),
  });
  const remove = useMutation({
    mutationFn: () => deleteRole(role!._id),
    onSuccess: () => done(t("org.roles.deleted")),
    onError: (err) => showError(errorMessage(err, t)),
  });

  const limitOk = limit.trim() === "" || (Number.isFinite(Number(limit)) && Number(limit) >= 0);

  return (
    <ModalShell
      open
      onClose={onClose}
      title={role ? role.name : t("org.roles.new")}
      subtitle={t("org.roles.modalSub")}
      closeLabel={t("common.close")}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          {role ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-danger">{t("org.roles.deleteConfirm")}</span>
                <Button size="sm" variant="danger" isLoading={remove.isPending} onClick={() => remove.mutate()}>
                  {t("common.delete")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                  {t("common.cancel")}
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="ghost" className="text-danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={14} aria-hidden="true" />
                {t("common.delete")}
              </Button>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-3">
            <Button variant="ghost" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button disabled={!name.trim() || !limitOk} isLoading={save.isPending} onClick={() => save.mutate()}>
              {t("common.save")}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {!role && templates.length ? (
          <div>
            <p className="text-sm font-semibold text-text">{t("org.roles.startFrom")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {templates.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => applyTemplate(tpl.key)}
                  className="min-h-9 rounded-full border border-border px-3 text-sm font-medium text-text outline-none hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {t(`org.template.${tpl.key}.name`, { defaultValue: tpl.name })}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("org.fields.roleName")} htmlFor="r-name">
            <input id="r-name" className={inputClass} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={t("org.roles.namePlaceholder")} />
          </Field>
          <Field label={t("org.fields.approvalLimit")} hint={t("org.roles.limitHint")} htmlFor="r-limit">
            <input id="r-limit" className={inputClass} inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value.replace(/[^\d]/g, ""))} placeholder={t("org.roles.noLimit")} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t("org.fields.description")} htmlFor="r-desc">
              <input id="r-desc" className={inputClass} value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />
            </Field>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="bg-surface-muted text-xs text-text-muted">
              <tr>
                <th className="px-3 py-2 text-start font-semibold">{t("org.roles.module")}</th>
                {ACTIONS.map((a) => (
                  <th key={a} className="px-2 py-2 text-center font-semibold">
                    {t(`org.action.${a}`)}
                  </th>
                ))}
                <th className="px-2 py-2 text-center font-semibold">{t("org.action.all")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {MODULES.map((m) => (
                <tr key={m}>
                  <th scope="row" className="px-3 py-2 text-start font-medium text-text">
                    {t(`org.module.${m}`)}
                    <span className="block text-xs font-normal text-text-muted">{t(`org.moduleHint.${m}`)}</span>
                  </th>
                  {ACTIONS.map((a) => (
                    <td key={a} className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${t(`org.module.${m}`)}: ${t(`org.action.${a}`)}`}
                        className="h-5 w-5 cursor-pointer accent-[var(--color-primary)]"
                        checked={has(m, a)}
                        onChange={() => toggle(m, a)}
                      />
                    </td>
                  ))}
                  <td className="px-2 py-2 text-center">
                    <input
                      type="checkbox"
                      aria-label={`${t(`org.module.${m}`)}: ${t("org.action.all")}`}
                      className="h-5 w-5 cursor-pointer accent-[var(--color-primary)]"
                      checked={(perms[m]?.length ?? 0) === ACTIONS.length}
                      onChange={() => toggleRow(m)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-text-muted">{t("org.roles.matrixHint")}</p>

        {has("teamchat", "view") ? (
          <fieldset className="rounded-xl border border-border p-4">
            <legend className="px-1 text-sm font-semibold text-text">{t("org.roles.chatScope")}</legend>
            <p className="text-xs text-text-muted">{t("org.roles.chatScopeHint")}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {TEAM_CHAT_SCOPES.map((s) => (
                <label
                  key={s}
                  className={`flex min-h-11 cursor-pointer gap-2 rounded-lg border p-3 text-sm ${scope === s ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <input type="radio" name="chat-scope" className="mt-0.5 accent-[var(--color-primary)]" checked={scope === s} onChange={() => setScope(s)} />
                  <span>
                    <span className="block font-semibold text-text">{t(`org.roles.scope.${s}`)}</span>
                    <span className="block text-xs text-text-muted">{t(`org.roles.scopeHint.${s}`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
      </div>
    </ModalShell>
  );
}
