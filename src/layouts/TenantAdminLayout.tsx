import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { ChevronDown, ChevronLeft, ChevronRight, Search, Settings, X } from "lucide-react";
import { BrandIcon } from "../components/layout/BrandIcon";
import { canSee, tenantNav } from "../lib/nav";
import { allows } from "../lib/org-api";
import { useAppSetup } from "../lib/use-app-setup";
import { PLAN_PATH, usePlan } from "../lib/use-plan";
import { useAuthStore } from "../lib/auth-store";
import { getPageMeta } from "../lib/pageMeta";
import { getProfile } from "../lib/auth-api";
import { MobileBottomNav } from "../components/layout/MobileBottomNav";
import { MobileTopBar } from "../components/layout/MobileTopBar";
import { QuickActionSheet } from "../components/layout/QuickActionSheet";
import { PlanBanner } from "../components/layout/PlanBanner";
import { AskMunshiBanner } from "../components/layout/AskMunshiBanner";
import { UserMenu } from "../components/layout/UserMenu";
import { NotificationsMenu } from "../components/layout/NotificationsMenu";
import { OnboardingModal } from "../components/onboarding/OnboardingModal";
import { FeatureTour, tourSeen } from "../components/tour/FeatureTour";
import { NewOrderModal } from "../components/orders/NewOrderModal";
import { NewSaleModal } from "../components/orders/NewSaleModal";
import { NewPurchaseModal } from "../components/purchases/NewPurchaseModal";
import { AddCustomerModal } from "../components/customers/AddCustomerModal";
import { AddExpenseModal } from "../components/cashbook/AddExpenseModal";
import { useNewOrderModalStore } from "../lib/new-order-store";
import { useNewSaleModalStore } from "../lib/new-sale-store";
import { ChatLive } from "../components/chat/ChatLive";
import { TeamChatLive } from "../components/team-chat/TeamChatLive";
import { getTeamUnread, teamChatKeys } from "../lib/team-chat-api";
import { AppNotificationPrompt } from "../components/chat/AppNotificationPrompt";
import { CHAT_ROLES, getUnreadTotal } from "../lib/chat-api";
import { chatKeys } from "../lib/chat-cache";
import { readBrandStorage } from "../lib/brand-storage";
import { AiPageHeader } from "../components/ai/AiPageHeader";
import { StarterSetupModal } from "../components/ai/StarterSetupModal";
import { starterSetupDone, useStarterSetupStore } from "../lib/starter-setup-store";
import { listProducts } from "../lib/products-api";
import { listCustomers } from "../lib/customers-api";
import { listSuppliers } from "../lib/suppliers-api";

const ONBOARDING_SKIPPED_KEY = "voicemunshi.onboarding-skipped";

// Full-page forms (not modals) get their own Cancel/Save actions, so the
// global FAB and bottom nav would only sit on top of the form with nothing
// useful to add — hide them on these routes instead of the usual pages.
const FULL_PAGE_FORM_PATTERNS = [
  /^\/app\/inventory\/new$/,
  /^\/app\/inventory\/[^/]+\/edit$/,
  /^\/app\/staff\/new$/,
  /^\/app\/staff\/[^/]+\/edit$/,
];

function isFullPageForm(pathname: string): boolean {
  return FULL_PAGE_FORM_PATTERNS.some((pattern) => pattern.test(pathname));
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** Desktop sidebar: the business's initials on a brand-orange disc. */
function BusinessBadge({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={clsx("h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary", className)}
    >
      {initialsFor(name)}
    </span>
  );
}

export function TenantAdminLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const aiRoute = location.pathname.replace(/\/+$/, "") === "/app/ai";
  const [viewport, setViewport] = useState<{ height: number; top: number } | null>(null);
  useEffect(() => {
    if (!aiRoute) return;
    document.documentElement.classList.add("vm-ai-active");
    const vv = window.visualViewport;
    const update = () => setViewport(vv ? { height: vv.height, top: vv.offsetTop } : null);
    update();
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    return () => {
      document.documentElement.classList.remove("vm-ai-active");
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
    };
  }, [aiRoute]);
  // Desktop: text a step larger inside the app (see .app-root in index.css).
  useEffect(() => {
    document.documentElement.classList.add("app-root");
    return () => document.documentElement.classList.remove("app-root");
  }, []);
  const user = useAuthStore((state) => state.user);
  const { features: appFeatures, vocab } = useAppSetup();
  const plan = usePlan();
  const clearSession = useAuthStore((state) => state.clearSession);
  const updateUser = useAuthStore((state) => state.updateUser);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const queryClient = useQueryClient();
  const newOrderOpen = useNewOrderModalStore((state) => state.open);
  const openNewOrder = useNewOrderModalStore((state) => state.openModal);
  const closeNewOrder = useNewOrderModalStore((state) => state.closeModal);
  const newSaleOpen = useNewSaleModalStore((state) => state.open);
  const openNewSale = useNewSaleModalStore((state) => state.openModal);
  const closeNewSale = useNewSaleModalStore((state) => state.closeModal);
  // Skipping setup is remembered per business, so a new account in the same tab still gets the wizard.
  const [dismissedFor, setDismissedFor] = useState<string | null>(() => {
    try {
      return readBrandStorage(sessionStorage, ONBOARDING_SKIPPED_KEY);
    } catch {
      return null;
    }
  });

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
  });

  useEffect(() => {
    if (!profile) return;
    updateUser({ name: profile.name, email: profile.email, tenantId: profile.tenant?.tenantId ?? null, role: profile.role, access: profile.access ?? null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  // Only the owner sets the business up; staff logins never see the setup wizard.
  const tenantId = profile?.tenant?.tenantId ?? null;
  const showOnboarding =
    Boolean(profile) && profile?.role === "OWNER" && !profile?.tenant?.onboarding.completed && (tenantId === null || dismissedFor !== tenantId);

  // A new account's first two sign-ins: a short tour of what Munshi does (after the setup
  // wizard, never on top of it). Older accounts and the third sign-in on never see it; once
  // finished or skipped on this device it stays closed.
  const [tourClosed, setTourClosed] = useState(false);
  const showTour = Boolean(profile?.showFeatureTour) && !showOnboarding && !tourClosed && !tourSeen(profile?.userId);
  const tourOpen = useRef(showTour);
  tourOpen.current = showTour;

  // A new business on Munshi for the first time (setup and tour done): Munshi asks for
  // products, customers and suppliers, then a three-step popup opens. Once closed, never again.
  const starterPhase = useStarterSetupStore((state) => state.phase);
  const startStarter = useStarterSetupStore((state) => state.start);
  const closeStarter = useStarterSetupStore((state) => state.close);
  const starterEligible =
    aiRoute && !showOnboarding && !showTour && starterPhase === "idle" && profile?.role === "OWNER" && Boolean(profile?.tenant?.onboarding.completed) && Boolean(profile?.showFeatureTour) && tenantId !== null && !starterSetupDone(tenantId);
  const starterNeeded = useQuery({
    queryKey: ["starter-setup-needed", tenantId],
    enabled: starterEligible,
    staleTime: Infinity,
    queryFn: async () => {
      const [products, customers, suppliers] = await Promise.all([listProducts(), listCustomers(), listSuppliers()]);
      return products.length === 0 || customers.length === 0 || suppliers.length === 0;
    },
  });
  useEffect(() => {
    if (starterEligible && starterNeeded.data && tenantId) startStarter(tenantId);
  }, [starterEligible, starterNeeded.data, tenantId, startStarter]);

  // Back after a while (30 min+): open Munshi with a greeting, like opening a chat.
  // Only when the app opens on its home screen, so a shared link still goes where it points.
  useEffect(() => {
    const KEY = "voicemunshi.lastActiveAt";
    const GAP_MS = 30 * 60 * 1000;
    const read = () => {
      try {
        return Number(localStorage.getItem(KEY) || 0);
      } catch {
        return 0;
      }
    };
    const write = () => {
      try {
        localStorage.setItem(KEY, String(Date.now()));
      } catch {
        // Without storage there's simply no greeting.
      }
    };
    const maybeGreet = () => {
      const last = read();
      const path = window.location.pathname.replace(/\/+$/, "");
      if (last && Date.now() - last > GAP_MS && !tourOpen.current && (path === "/app" || path === "/app/ai")) {
        navigate("/app/ai", { state: { greet: Date.now() } });
      }
      write();
    };
    maybeGreet();
    const onVisibility = () => (document.visibilityState === "visible" ? maybeGreet() : write());
    document.addEventListener("visibilitychange", onVisibility);
    const timer = window.setInterval(write, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismissOnboarding = () => {
    try {
      if (tenantId) sessionStorage.setItem(ONBOARDING_SKIPPED_KEY, tenantId);
    } catch {
      // Private mode: skipping still works until the page reloads.
    }
    setDismissedFor(tenantId);
  };

  // Navigating on a phone should dismiss the drawer, not leave it covering the page.
  useEffect(() => {
    setDrawerOpen(false);
    setQuickActionsOpen(false);
  }, [location.pathname]);

  // Ctrl+K / Cmd+K anywhere, or "/" when not typing, opens Search.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, select, [contenteditable='true']");
      if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") || (event.key === "/" && !typing)) {
        event.preventDefault();
        navigate("/app/search");
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  const handleLogout = () => {
    clearSession();
    navigate("/login", { replace: true });
  };

  const chatAllowed = Boolean(user?.role && ((CHAT_ROLES as readonly string[]).includes(user.role) || (user.role === "MEMBER" && allows(user.access, "chats"))));
  const chatUnread = useQuery({ queryKey: chatKeys.unread, queryFn: getUnreadTotal, enabled: chatAllowed, refetchInterval: 120_000 }).data?.total ?? 0;
  const { title, subtitle } = getPageMeta(location.pathname, vocab);
  const visibleNav = tenantNav.filter((item) => canSee(item, user?.role, appFeatures, user?.access));
  // Chat: full-height page; an open chat on a phone hides the app bars (it has its own header and input).
  const canChat = chatAllowed;
  // Team chat (inside the business): owner, managers, older fixed logins, and roles that include it.
  const teamChatAllowed = Boolean(user?.role && (user.role !== "MEMBER" || allows(user.access, "teamchat")));
  const teamUnread = useQuery({ queryKey: teamChatKeys.unread, queryFn: getTeamUnread, enabled: teamChatAllowed, refetchInterval: 120_000 }).data?.total ?? 0;
  const chatRoute = location.pathname.startsWith("/app/chats") || location.pathname.startsWith("/app/team-chat");
  const chatOpen = /^\/app\/(chats|team-chat)\/[^/]+$/.test(location.pathname);
  const hideMobileBars = isFullPageForm(location.pathname) || chatOpen;
  const navGroups = (["main", "sell", "stock", "money", "manage"] as const)
    .map((group) => ({ group, items: visibleNav.filter((item) => (item.group ?? "main") === group) }))
    .filter((g) => g.items.length > 0);
  const planLine =
    plan.status === "trial"
      ? t("layout.planTrial", { count: plan.daysLeft })
      : plan.status === "expired"
        ? t("layout.planEnded")
        : t(`plan.name.${plan.plan ?? "basic"}`) + " · " + t("layout.planDays", { count: plan.daysLeft });

  return (
    <div className={clsx("flex h-dvh overflow-hidden bg-background lg:bg-desk-backdrop", aiRoute && "vm-ai-layout")}
      style={aiRoute && viewport ? { height: `min(100dvh, ${viewport.height}px)`, transform: `translateY(${viewport.top}px)` } : undefined}>
      {drawerOpen && (
        <button
          type="button"
          aria-label={t("layout.closeNavigation")}
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-30 bg-text/30 lg:hidden"
        />
      )}

      <aside
        className={clsx(
          "z-40 flex shrink-0 flex-col bg-surface transition-transform",
          "max-lg:fixed max-lg:inset-y-0 max-lg:start-0 max-lg:w-72 max-lg:border-e max-lg:border-surface-variant",
          // Desktop: a frosted card floating on the warm canvas.
          "lg:glass-card lg:my-3 lg:ms-3 lg:p-1.5 lg:transition-[width]",
          drawerOpen ? "max-lg:translate-x-0" : "max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full",
          collapsed ? "lg:w-20" : "lg:w-68"
        )}
      >
        <div
          className={clsx(
            "flex shrink-0 items-center justify-between gap-2 px-4 pb-3 pt-4",
            "lg:m-1.5 lg:mb-2 lg:rounded-3xl lg:p-2.5 lg:glass-tile lg:shadow-sm",
            collapsed && "lg:flex-col lg:px-1.5"
          )}
        >
          {collapsed ? (
            <BusinessBadge name={profile?.tenant?.businessName ?? t("brand.name")} className="hidden lg:flex" />
          ) : (
            <div className="flex min-w-0 items-center gap-2.5">
              <BrandIcon className="h-9 w-9 lg:hidden" />
              <BusinessBadge name={profile?.tenant?.businessName ?? t("brand.name")} className="hidden lg:flex" />
              <div className="min-w-0">
                <div className="truncate text-base font-extrabold leading-tight tracking-tight text-text lg:text-sm lg:font-bold">
                  {profile?.tenant?.businessName ?? t("brand.name")}
                </div>
                <NavLink
                  to={PLAN_PATH}
                  className="mt-0.5 block truncate text-xs font-semibold leading-tight text-text-muted outline-none hover:text-primary focus-visible:underline"
                >
                  {planLine}
                </NavLink>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? t("layout.expandSidebar") : t("layout.collapseSidebar")}
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-variant text-text-muted outline-none transition-colors hover:bg-surface-container-high hover:text-text focus-visible:ring-2 focus-visible:ring-primary/40 lg:flex"
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label={t("layout.closeNavigation")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-surface-variant bg-surface text-text-muted outline-none transition-colors hover:bg-surface-muted hover:text-text focus-visible:ring-2 focus-visible:ring-primary/40 lg:hidden"
          >
            <X size={16} />
          </button>
        </div>


        <nav aria-label={t("layout.mainNavigation")} className="scrollbar-hide flex-1 overflow-y-auto border-t border-surface-variant px-3 py-2 lg:border-t-0 lg:px-1.5">
          {navGroups.map(({ group, items }, groupIndex) => (
            <div key={group} className={clsx(groupIndex > 0 && "mt-2 border-t border-surface-variant pt-2 lg:mt-3 lg:border-t-0 lg:pt-0", collapsed && "lg:mt-1 lg:pt-1")}>
              {group !== "main" ? (
                <p className={clsx("px-3 pb-1 pt-1 text-[0.6875rem] font-semibold uppercase tracking-wider text-text-muted", collapsed && "lg:hidden")}>
                  {t(`nav.group.${group}`)}
                </p>
              ) : null}
              <div className="space-y-0.5">
                {items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/app"}
                    title={collapsed ? t(item.labelKey) : undefined}
                    className={({ isActive }) =>
                      clsx(
                        "relative flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm outline-none transition-colors lg:min-h-9 lg:rounded-full",
                        "focus-visible:ring-2 focus-visible:ring-primary/40",
                        collapsed && "lg:justify-center lg:px-0",
                        isActive
                          ? "bg-primary font-semibold text-on-primary lg:shadow-sm"
                          : "font-medium text-text-muted hover:bg-surface-muted hover:text-text lg:text-text-subtle lg:hover:bg-white/80"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.icon size={18} strokeWidth={isActive ? 2.1 : 1.75} className="shrink-0" />
                        <span className={clsx("truncate", collapsed && "lg:hidden")}>{t(item.labelKey)}</span>
                        {item.path === "/app/team-chat" && teamUnread ? (
                          <span
                            className={clsx(
                              "ms-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[0.6875rem] font-bold",
                              isActive ? "bg-on-primary text-primary" : "bg-primary text-on-primary",
                              collapsed && "lg:absolute lg:end-1.5 lg:top-1 lg:h-4 lg:min-w-4 lg:px-1 lg:text-[0.625rem]"
                            )}
                            aria-label={t("chat.unreadCount", { count: teamUnread })}
                          >
                            {teamUnread > 99 ? "99+" : teamUnread}
                          </span>
                        ) : null}
                        {item.path === "/app/chats" && chatUnread ? (
                          <span
                            className={clsx(
                              "ms-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[0.6875rem] font-bold",
                              isActive ? "bg-on-primary text-primary" : "bg-primary text-on-primary",
                              collapsed && "lg:absolute lg:end-1.5 lg:top-1 lg:h-4 lg:min-w-4 lg:px-1 lg:text-[0.625rem]"
                            )}
                            aria-label={t("chat.unreadCount", { count: chatUnread })}
                          >
                            {chatUnread > 99 ? "99+" : chatUnread}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-surface-variant px-3 py-2 lg:border-t-0 lg:p-1.5">
          <UserMenu
            onLogout={handleLogout}
            menuClassName="bottom-full start-0 mb-2"
            trigger={({ open, toggle }) => (
              <div
                className={clsx(
                  "flex items-center gap-1 rounded-2xl border border-primary/15 bg-linear-to-br from-primary-container to-[#ffe4d3] p-1.5 shadow-sm transition-shadow",
                  "lg:rounded-full",
                  open && "ring-2 ring-primary/25",
                  collapsed && "lg:justify-center lg:p-1"
                )}
              >
                <button
                  type="button"
                  onClick={toggle}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  title={collapsed ? (user?.name ?? t("layout.account")) : undefined}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full p-0.5 pe-1.5 text-start outline-none transition-colors hover:bg-white/60 focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-xs font-bold text-on-primary shadow-sm ring-2 ring-white"
                  >
                    {initialsFor(user?.name ?? "?")}
                  </span>
                  <span className={clsx("min-w-0 flex-1", collapsed && "lg:hidden")}>
                    <span className="block truncate text-sm font-semibold leading-tight text-text">{user?.name ?? t("layout.account")}</span>
                    <span className="mt-0.5 block truncate text-xs font-medium leading-tight text-on-primary-container">
                      {user?.role === "MEMBER" && user.access?.roleName ? user.access.roleName : user?.role ? t(`team.role.${user.role}`, { defaultValue: user.email ?? "" }) : (user?.email ?? "")}
                    </span>
                  </span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={clsx("shrink-0 text-on-primary-container transition-transform", open && "rotate-180", collapsed && "lg:hidden")}
                  />
                </button>
                <NavLink
                  to="/app/settings"
                  aria-label={t("layout.userMenu.settings")}
                  title={t("layout.userMenu.settings")}
                  className={({ isActive }) =>
                    clsx(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/40",
                      isActive ? "bg-primary text-on-primary" : "bg-white/80 text-on-primary-container hover:bg-white hover:text-primary",
                      collapsed && "lg:hidden"
                    )
                  }
                >
                  <Settings size={16} strokeWidth={1.9} aria-hidden="true" />
                </NavLink>
              </div>
            )}
          />
        </div>
      </aside>

      <div className="vm-app-column flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Desktop header: page title + utility icons. */}
        {aiRoute ? <AiPageHeader onMenuClick={() => window.matchMedia("(min-width: 1024px)").matches ? setCollapsed(value => !value) : setDrawerOpen(true)} onLogout={handleLogout} /> : <header className="glass-card mx-8 mt-3 hidden shrink-0 items-center justify-between gap-3 px-5 py-2.5 lg:flex">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight text-text">{title}</h1>
            {subtitle ? <p className="mt-0.5 truncate text-xs text-text-muted">{subtitle}</p> : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/app/search")}
              className="flex h-10 w-72 items-center gap-2.5 rounded-full border border-border bg-surface/85 px-4 text-start text-sm text-text-muted shadow-[0_1px_2px_rgba(16,24,40,0.025)] outline-none transition-colors hover:border-border-strong focus-visible:border-primary/35 focus-visible:ring-2 focus-visible:ring-primary/5"
            >
              <Search size={17} strokeWidth={1.75} className="shrink-0 text-icon" aria-hidden="true" />
              <span className="flex-1 truncate">{t("search.headerPlaceholder")}</span>
              <kbd className="rounded-md bg-surface-variant px-1.5 py-0.5 font-mono text-xs text-text-muted">Ctrl K</kbd>
            </button>
            <NotificationsMenu variant="desktop" />
          </div>
        </header>}

        {/* Mobile header: hamburger + tenant switcher, no duplicate page title. */}
        {chatOpen || aiRoute ? null : (
        <MobileTopBar
          chatUnread={canChat ? chatUnread : null}
          onChatClick={canChat ? () => navigate("/app/chats") : undefined}
          onMenuClick={() => setDrawerOpen(true)}
          onSearchClick={() => navigate("/app/search")}
          businessName={profile?.tenant?.businessName ?? "—"}
          location={title}
          userInitials={initialsFor(user?.name ?? "?")}
          onLogout={handleLogout}
        />
        )}

        {/* Bottom padding clears the fixed mobile nav bar — skipped on full-page forms, which have no bottom nav to clear. */}
        <main
          className={clsx(
            aiRoute ? "vm-ai-main" : chatRoute
              ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:px-8 lg:pb-6 lg:pt-6"
              : "min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pt-4 lg:px-8 lg:pb-6 lg:pt-4",
            !aiRoute && (hideMobileBars ? (chatRoute ? "pb-0" : "pb-4") : "pb-[calc(6.5rem+max(0.75rem,env(safe-area-inset-bottom)))]")
          )}
        >
          {chatRoute ? null : <PlanBanner />}
          {!chatRoute && !["/app", "/app/", "/app/ai", "/app/inventory"].includes(location.pathname) && !location.pathname.startsWith("/app/inventory/") && !isFullPageForm(location.pathname) ? <AskMunshiBanner /> : null}
          <Outlet />
        </main>
      </div>

      {!hideMobileBars && (
        <>
          {/* Hidden while the side menu is open, so it never covers the account area at its bottom. */}
          {!drawerOpen && !aiRoute ? (
            <MobileBottomNav onQuickAction={() => setQuickActionsOpen((open) => !open)} quickActionsOpen={quickActionsOpen} />
          ) : null}
          <QuickActionSheet
            open={quickActionsOpen}
            onClose={() => setQuickActionsOpen(false)}
            onNewPurchase={() => setPurchaseOpen(true)}
            onAddCustomer={() => setAddCustomerOpen(true)}
            onAddExpense={() => setExpenseOpen(true)}
            onNavigate={(path) => navigate(path)}
            onNewOrder={openNewOrder}
            onNewSale={openNewSale}
          />
        </>
      )}
      {canChat || teamChatAllowed ? <ChatLive /> : null}
      {teamChatAllowed ? <TeamChatLive /> : null}
      {/* Android app: ask once to allow notifications (chat messages ring the phone). */}
      {canChat && !showOnboarding && !showTour ? <AppNotificationPrompt /> : null}
      <OnboardingModal open={showOnboarding} onClose={dismissOnboarding} />
      {showTour ? <FeatureTour userId={profile?.userId} onClose={() => setTourClosed(true)} /> : null}
      <StarterSetupModal open={starterPhase === "open"} onClose={closeStarter} />
      <NewOrderModal open={newOrderOpen} onClose={closeNewOrder} />
      <NewSaleModal open={newSaleOpen} onClose={closeNewSale} />
      <NewPurchaseModal open={purchaseOpen} onClose={() => setPurchaseOpen(false)} />
      <AddCustomerModal open={addCustomerOpen} onClose={() => setAddCustomerOpen(false)} />
      {/* Opened from the quick-action sheet; works whether or not Rokad bahi is switched on. */}
      <AddExpenseModal
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ["expenses"] });
          queryClient.invalidateQueries({ queryKey: ["daybook"] });
        }}
      />
    </div>
  );
}
