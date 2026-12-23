import { createBrowserRouter } from "react-router-dom";
import { TenantAdminLayout } from "../layouts/TenantAdminLayout";
import { DashboardPage } from "../pages/DashboardPage";
import { InventoryPage } from "../pages/inventory/InventoryPage";
import { ProductFormPage } from "../pages/inventory/ProductFormPage";
import { ProductDetailPage } from "../pages/inventory/ProductDetailPage";
import { ArchivedProductsPage } from "../pages/inventory/ArchivedProductsPage";
import { SalesPage } from "../pages/sales/SalesPage";
import { RecordBillsPage } from "../pages/sales/RecordBillsPage";
import { PurchasesPage } from "../pages/purchases/PurchasesPage";
import { CustomersPage } from "../pages/customers/CustomersPage";
import { KhataPage } from "../pages/khata/KhataPage";
import { NotificationsPage } from "../pages/notifications/NotificationsPage";
import { NotificationDocumentPage } from "../pages/notifications/NotificationDocumentPage";
import { SuppliersPage } from "../pages/suppliers/SuppliersPage";
import { WarehousesPage } from "../pages/warehouses/WarehousesPage";
import { ReportsPage } from "../pages/reports/ReportsPage";
import { AiPage } from "../pages/ai/AiPage";
import { StaffPage } from "../pages/staff/StaffPage";
import { ApprovalsPage } from "../pages/approvals/ApprovalsPage";
import { StaffFormPage } from "../pages/staff/StaffFormPage";
import { SettingsPage } from "../pages/settings/SettingsPage";
import { CashbookPage } from "../pages/cashbook/CashbookPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";
import { LandingPage } from "../pages/landing/LandingPage";
import { WelcomePage } from "../pages/welcome/WelcomePage";
import { DemoPage } from "../pages/welcome/DemoPage";
import { SearchPage } from "../pages/search/SearchPage";
import { ProtectedRoute } from "./ProtectedRoute";
import { GuestRoute } from "./GuestRoute";
import { AdminLayout } from "../layouts/AdminLayout";
import { AdminLoginPage } from "../pages/admin/AdminLoginPage";
import { AdminOverviewPage } from "../pages/admin/AdminOverviewPage";
import { AdminBusinessesPage } from "../pages/admin/AdminBusinessesPage";
import { AdminUsersPage } from "../pages/admin/AdminUsersPage";
import { AdminSettingsPage } from "../pages/admin/AdminSettingsPage";
import { AdminGrowthPage } from "../pages/admin/AdminGrowthPage";
import { AdminCostsPage } from "../pages/admin/AdminCostsPage";
import { AdminBroadcastsPage } from "../pages/admin/AdminBroadcastsPage";
import { CataloguesPage } from "../pages/catalogue/CataloguesPage";
import { ChatsPage } from "../pages/chats/ChatsPage";
import { TeamChatPage } from "../pages/team-chat/TeamChatPage";
import { PublicCataloguePage } from "../pages/catalogue/PublicCataloguePage";
import { SeoPage } from "../pages/seo/SeoPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { LegalPage } from "../pages/legal/LegalPage";
import { SEO_PAGES } from "../lib/seo-pages";

export const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  // Public keyword pages (voice billing, awaz se hisaab, Munshi AI…); pre-rendered at build.
  ...SEO_PAGES.map(page => ({ path: page.path, element: <SeoPage page={page} /> })),
  { path: "/welcome", element: <WelcomePage /> },
  { path: "/privacy", element: <LegalPage kind="privacy" /> },
  { path: "/terms", element: <LegalPage kind="terms" /> },
  { path: "/demo", element: <DemoPage /> },
  { element: <GuestRoute />, children: [
    { path: "/login", element: <LoginPage /> },
    { path: "/register", element: <RegisterPage /> },
    { path: "/forgot-password", element: <ForgotPasswordPage /> },
  ] },
  // A shop's shared catalogue: public, no sign-in.
  { path: "/c/:token", element: <PublicCataloguePage /> },
  // VoiceMunshi team console: its own sign-in and session, separate from shop logins.
  { path: "/admin/login", element: <AdminLoginPage /> },
  {
    // Founder's console (PLATFORM_ADMIN logins; signed-out → /admin/login).
    path: "/admin",
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminOverviewPage /> },
      { path: "growth", element: <AdminGrowthPage /> },
      { path: "costs", element: <AdminCostsPage /> },
      { path: "businesses", element: <AdminBusinessesPage /> },
      { path: "users", element: <AdminUsersPage /> },
      { path: "broadcasts", element: <AdminBroadcastsPage /> },
      { path: "settings", element: <AdminSettingsPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/app",
        element: <TenantAdminLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: "sales", element: <SalesPage /> },
          { path: "record-bills", element: <RecordBillsPage /> },
          { path: "purchases", element: <PurchasesPage /> },
          { path: "inventory", element: <InventoryPage /> },
          { path: "inventory/new", element: <ProductFormPage /> },
          { path: "inventory/archive", element: <ArchivedProductsPage /> },
          { path: "inventory/:id/edit", element: <ProductFormPage /> },
          { path: "inventory/:id", element: <ProductDetailPage /> },
          { path: "customers", element: <CustomersPage /> },
          { path: "khata", element: <KhataPage /> },
          { path: "notifications", element: <NotificationsPage /> },
          { path: "invoices/:id", element: <NotificationDocumentPage kind="invoice" /> },
          { path: "purchases/:id", element: <NotificationDocumentPage kind="purchase" /> },
          { path: "suppliers", element: <SuppliersPage /> },
          { path: "warehouses", element: <WarehousesPage /> },
          { path: "reports", element: <ReportsPage /> },
          { path: "ai", element: <AiPage /> },
          { path: "search", element: <SearchPage /> },
          { path: "staff", element: <StaffPage /> },
          { path: "approvals", element: <ApprovalsPage /> },
          { path: "staff/new", element: <StaffFormPage /> },
          { path: "staff/:id/edit", element: <StaffFormPage /> },
          { path: "settings", element: <SettingsPage /> },
          { path: "cashbook", element: <CashbookPage /> },
          { path: "catalogue", element: <CataloguesPage /> },
          { path: "chats", element: <ChatsPage /> },
          { path: "chats/:conversationId", element: <ChatsPage /> },
          { path: "team-chat", element: <TeamChatPage /> },
          { path: "team-chat/:chatId", element: <TeamChatPage /> },
        ],
      },
    ],
  },
  // Unknown URLs: a friendly page (noindex via SiteMetadata) instead of the router's error screen.
  { path: "*", element: <NotFoundPage /> },
]);
