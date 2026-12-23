import { apiFetch } from "./api";

/** Modules and actions a role can be given (same list as the server). */
export const MODULES = [
  "sales",
  "customers",
  "khata",
  "products",
  "stock",
  "purchases",
  "suppliers",
  "expenses",
  "reports",
  "staff",
  "attendance",
  "payroll",
  "team",
  "settings",
  "chats",
  "teamchat",
] as const;
export type Module = (typeof MODULES)[number];
export const ACTIONS = ["view", "create", "edit", "delete"] as const;
export type Action = (typeof ACTIONS)[number];
export type Permissions = Partial<Record<Module, Action[]>>;

/** Who a role's people can message in team chat. */
export const TEAM_CHAT_SCOPES = ["everyone", "department", "line"] as const;
export type TeamChatScope = (typeof TEAM_CHAT_SCOPES)[number];

export interface Access {
  roleName: string | null;
  permissions: Permissions;
  approvalLimit: number | null;
  teamChatScope?: TeamChatScope;
}

export function allows(access: Access | null | undefined, module: Module, action: Action = "view"): boolean {
  return Boolean(access?.permissions?.[module]?.includes(action));
}

export interface Ref {
  _id: string;
  name: string;
}

export interface Member {
  _id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: "OWNER" | "SUPER_ADMIN" | "MANAGER" | "SALESMAN" | "WAREHOUSE_STAFF" | "MEMBER";
  accessRoleId: string | null;
  accessRoleName: string | null;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  staffId: string | null;
  department: Ref | null;
  designation: { _id: string; title: string; level: number | null } | null;
  reportsTo: Ref | null;
}

export interface AccessRole {
  _id: string;
  name: string;
  description: string;
  permissions: Permissions;
  approvalLimit: number | null;
  teamChatScope?: TeamChatScope;
  members: number;
}

export interface RoleTemplate {
  key: string;
  name: string;
  description: string;
  permissions: Permissions;
  approvalLimit: number | null;
}

export interface MemberInput {
  name?: string;
  phone?: string;
  email?: string;
  password?: string;
  role?: "MANAGER" | "SALESMAN" | "WAREHOUSE_STAFF";
  accessRoleId?: string;
  staffId?: string;
  departmentId?: string | null;
  designationId?: string | null;
  reportsTo?: string | null;
  isActive?: boolean;
}

export const listMembers = (): Promise<Member[]> => apiFetch("/team");
export const addMember = (input: MemberInput & { name: string }): Promise<Member> => apiFetch("/team", { method: "POST", body: JSON.stringify(input) });
export const updateMember = (id: string, input: MemberInput): Promise<Member> => apiFetch(`/team/${id}`, { method: "PATCH", body: JSON.stringify(input) });
export const removeAccess = (id: string): Promise<{ ok: true }> => apiFetch(`/team/${id}/remove`, { method: "POST" });

export const listRoles = (): Promise<{ roles: AccessRole[]; templates: RoleTemplate[] }> => apiFetch("/team/roles");
export type RoleInput = { name: string; description?: string; permissions: Permissions; approvalLimit: number | null; teamChatScope?: TeamChatScope };
export const createRole = (input: RoleInput): Promise<AccessRole> => apiFetch("/team/roles", { method: "POST", body: JSON.stringify(input) });
export const updateRole = (id: string, input: Partial<RoleInput>): Promise<AccessRole> => apiFetch(`/team/roles/${id}`, { method: "PATCH", body: JSON.stringify(input) });
export const deleteRole = (id: string): Promise<{ ok: true }> => apiFetch(`/team/roles/${id}`, { method: "DELETE" });

export interface DepartmentRow {
  _id: string;
  name: string;
  description?: string;
  headUserId: Ref | null;
  members: number;
}
export interface DesignationRow {
  _id: string;
  title: string;
  description?: string;
  level: number | null;
  departmentId: Ref | null;
  defaultAccessRoleId: Ref | null;
  members: number;
}
export type DepartmentInput = { name: string; description?: string; headUserId?: string | null };
export type DesignationInput = { title: string; description?: string; level?: number | null; departmentId?: string | null; defaultAccessRoleId?: string | null };

export const listDepartmentRows = (): Promise<DepartmentRow[]> => apiFetch("/staff/departments");
export const saveDepartment = (input: DepartmentInput, id?: string) =>
  apiFetch(id ? `/staff/departments/${id}` : "/staff/departments", { method: id ? "PATCH" : "POST", body: JSON.stringify(input) });
export const deleteDepartment = (id: string) => apiFetch(`/staff/departments/${id}`, { method: "DELETE" });
export const listDesignationRows = (): Promise<DesignationRow[]> => apiFetch("/staff/designations");
export const saveDesignation = (input: DesignationInput, id?: string) =>
  apiFetch(id ? `/staff/designations/${id}` : "/staff/designations", { method: id ? "PATCH" : "POST", body: JSON.stringify(input) });
export const deleteDesignation = (id: string) => apiFetch(`/staff/designations/${id}`, { method: "DELETE" });

// ---------- Approvals ----------

export const APPROVAL_KINDS = ["purchase", "quotation", "expense", "payment", "discount", "leave", "advance", "other"] as const;
export type ApprovalKind = (typeof APPROVAL_KINDS)[number];
export type ApprovalStatus = "pending" | "approved" | "rejected" | "cancelled";
export interface PersonRef {
  userId: string;
  name: string;
}
export interface ApprovalEvent {
  action: "submitted" | "approved" | "forwarded" | "rejected" | "cancelled";
  by: PersonRef;
  to?: PersonRef;
  note?: string;
  at: string;
}
export interface Approval {
  _id: string;
  number: string;
  kind: ApprovalKind;
  title: string;
  details?: string;
  amount?: number;
  reference?: string;
  createdBy: PersonRef;
  assignedTo: PersonRef | null;
  status: ApprovalStatus;
  history: ApprovalEvent[];
  createdAt: string;
  updatedAt: string;
}
export type ApprovalBox = "inbox" | "sent" | "done" | "all";
export interface Person {
  _id: string;
  name: string;
  title: string | null;
  owner: boolean;
}

export const listApprovals = (box: ApprovalBox): Promise<Approval[]> => apiFetch(`/approvals?box=${box}`);
export const approvalSummary = (): Promise<{ inbox: number; sentPending: number; approvalLimit: number | null; defaultApprover: PersonRef | null }> =>
  apiFetch("/approvals/summary");
export const getApproval = (id: string): Promise<Approval> => apiFetch(`/approvals/${id}`);
export const approvalPeople = (): Promise<Person[]> => apiFetch("/approvals/people");
export const sendApproval = (input: { kind: ApprovalKind; title: string; details?: string; amount?: number; reference?: string; to?: string }): Promise<Approval> =>
  apiFetch("/approvals", { method: "POST", body: JSON.stringify(input) });
export const decideApproval = (id: string, input: { action: "approve" | "forward" | "reject"; note?: string; to?: string }): Promise<Approval> =>
  apiFetch(`/approvals/${id}/decide`, { method: "POST", body: JSON.stringify(input) });
export const cancelApproval = (id: string): Promise<Approval> => apiFetch(`/approvals/${id}/cancel`, { method: "POST" });
