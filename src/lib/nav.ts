import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  BookOpen,
  LayoutGrid,
  Boxes,
  ChartColumn,
  ClipboardCheck,
  Building2,
  House,
  LayoutDashboard,
  MessagesSquare,
  Package,
  ReceiptText,
  NotebookPen,
  Settings,
  ShoppingCart,
  Sparkles,
  Truck,
  UserCog,
  Users,
  Wallet,
  Warehouse,
  UsersRound,
} from "lucide-react";
import type { UserRole } from "./auth-store";
import type { AppFeatures } from "./auth-api";
import { allows, type Access, type Module } from "./org-api";

export interface NavItem {
  labelKey: string;
  path: string;
  icon: LucideIcon;
  /** Staff roles that can't use this page (owner and manager see everything). */
  hiddenFor?: UserRole[];
  /** Shown only when this part of the app is switched on in the business setup. */
  feature?: keyof AppFeatures;
  /** Sidebar section (labels under nav.group.*); items of a group sit together. */
  group?: NavGroup;
  /** For logins with an owner-made role: shown when the role can view any of these. */
  modules?: Module[];
}

export type NavGroup = "main" | "sell" | "stock" | "money" | "manage";

/** Whether someone with this role should see a nav entry. */
export function canSee(item: NavItem, role: UserRole | undefined, features?: AppFeatures, access?: Access | null): boolean {
  if (item.feature && features && !features[item.feature]) return false;
  if (role === "MEMBER") return !item.modules || item.modules.some((m) => allows(access, m));
  return !role || !item.hiddenFor?.includes(role);
}

// Mirrors the Tenant Admin Navigation structure defined in CLAUDE.md section 11.
// All paths live under /app — the authenticated tenant admin shell — since "/"
// is the public marketing landing page. `labelKey` resolves against the `nav`
// namespace in src/locales/*.json via useTranslation().
export const tenantNav: NavItem[] = [
  { labelKey: "nav.dashboard", path: "/app", icon: LayoutDashboard, group: "main" },
  { labelKey: "nav.ai", path: "/app/ai", icon: Sparkles, group: "main" },
  // Shop-to-shop chat: owner and managers only (see backend chat.roles).
  { labelKey: "nav.chats", path: "/app/chats", icon: MessagesSquare, hiddenFor: ["SALESMAN", "WAREHOUSE_STAFF"], group: "main", modules: ["chats"] },
  // Chat inside the business (staff ↔ managers ↔ owner): anyone whose role has team chat.
  { labelKey: "nav.teamChat", path: "/app/team-chat", icon: UsersRound, group: "main", modules: ["teamchat"] },
  { labelKey: "nav.sales", path: "/app/sales", icon: ShoppingCart, hiddenFor: ["WAREHOUSE_STAFF"], group: "sell", modules: ["sales"] },
  // Kachchi parchi on their own series (R-0001): make GST bills of them, or delete them together.
  { labelKey: "nav.recordBills", path: "/app/record-bills", icon: NotebookPen, hiddenFor: ["SALESMAN", "WAREHOUSE_STAFF"], group: "sell", modules: ["sales"] },
  { labelKey: "nav.customers", path: "/app/customers", icon: Users, hiddenFor: ["WAREHOUSE_STAFF"], group: "sell", modules: ["customers"] },
  { labelKey: "nav.inventory", path: "/app/inventory", icon: Package, group: "stock", modules: ["products", "stock"] },
  { labelKey: "nav.purchases", path: "/app/purchases", icon: Truck, hiddenFor: ["SALESMAN"], feature: "purchases", group: "stock", modules: ["purchases"] },
  { labelKey: "nav.suppliers", path: "/app/suppliers", icon: Building2, hiddenFor: ["SALESMAN"], feature: "purchases", group: "stock", modules: ["suppliers"] },
  { labelKey: "nav.catalogue", path: "/app/catalogue", icon: LayoutGrid, hiddenFor: ["WAREHOUSE_STAFF"], group: "stock", modules: ["products"] },
  { labelKey: "nav.warehouses", path: "/app/warehouses", icon: Warehouse, feature: "warehouses", group: "stock", modules: ["stock"] },
  { labelKey: "nav.cashbook", path: "/app/cashbook", icon: Wallet, hiddenFor: ["SALESMAN", "WAREHOUSE_STAFF"], feature: "cashbook", group: "money", modules: ["expenses"] },
  { labelKey: "nav.khata", path: "/app/khata", icon: BookOpen, hiddenFor: ["WAREHOUSE_STAFF"], group: "money", modules: ["khata"] },
  { labelKey: "nav.reports", path: "/app/reports", icon: BarChart3, hiddenFor: ["SALESMAN", "WAREHOUSE_STAFF"], group: "money", modules: ["reports"] },
  { labelKey: "nav.staff", path: "/app/staff", icon: UserCog, hiddenFor: ["SALESMAN", "WAREHOUSE_STAFF"], feature: "staff", group: "manage", modules: ["staff", "team", "attendance", "payroll"] },
  // Every login can send requests up and answer the ones sent to them.
  { labelKey: "nav.approvals", path: "/app/approvals", icon: ClipboardCheck, group: "manage" },
  { labelKey: "nav.settings", path: "/app/settings", icon: Settings, group: "manage" },
];

export const inventorySubNav: NavItem[] = [
  { labelKey: "nav.products", path: "/app/inventory", icon: Boxes },
];

// Condensed set for the mobile bottom bar — the full nav lives in the drawer.
// Home · Bikri · [Munshi] · Khata · Hisaab (the Munshi button sits in the middle).
export const mobileBottomNav: NavItem[] = [
  { labelKey: "nav.bottom.home", path: "/app", icon: House },
  { labelKey: "nav.bottom.sales", path: "/app/sales", icon: ReceiptText, hiddenFor: ["WAREHOUSE_STAFF"], modules: ["sales"] },
  { labelKey: "nav.bottom.khata", path: "/app/khata", icon: BookOpen, hiddenFor: ["WAREHOUSE_STAFF"], modules: ["khata"] },
  { labelKey: "nav.bottom.accounts", path: "/app/reports", icon: ChartColumn, hiddenFor: ["SALESMAN", "WAREHOUSE_STAFF"], modules: ["reports"] },
];
