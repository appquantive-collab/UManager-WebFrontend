import { create } from "zustand";
import { rememberSignedIn } from "./tutorial";
import { clearBrandStorage, readBrandStorage } from "./brand-storage";

import type { Access } from "./org-api";

/** MEMBER: a login with an owner-made role (see `access`). */
export type UserRole = "SUPER_ADMIN" | "OWNER" | "MANAGER" | "SALESMAN" | "WAREHOUSE_STAFF" | "MEMBER";
export type PreferredLanguage = "en" | "hi" | "hi-Latn" | "pa" | "gu" | "ar";

export interface AuthUser {
  userId: string;
  tenantId: string | null;
  role: UserRole;
  name: string;
  email: string;
  preferredLanguage: PreferredLanguage;
  /** What this login may open (from the profile). */
  access?: Access | null;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  isHydrated: boolean;
  sessionVersion: number;
  setSession: (session: { accessToken: string; refreshToken: string; user: AuthUser }) => void;
  setAccessToken: (accessToken: string, refreshToken?: string) => void;
  updateUser: (patch: Partial<AuthUser>) => void;
  clearSession: () => void;
}

const STORAGE_KEY = "voicemunshi.auth";

function loadPersisted(): Pick<AuthState, "accessToken" | "refreshToken" | "user"> {
  try {
    const raw = readBrandStorage(localStorage, STORAGE_KEY);
    if (!raw) return { accessToken: null, refreshToken: null, user: null };
    const session = JSON.parse(raw);
    if (session?.accessToken) rememberSignedIn();
    return session;
  } catch {
    return { accessToken: null, refreshToken: null, user: null };
  }
}

function persist(state: Pick<AuthState, "accessToken" | "refreshToken" | "user">) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage failures (private browsing, quota, etc.)
  }
}

const initialSession = loadPersisted();

export const useAuthStore = create<AuthState>((set, get) => ({
  ...initialSession,
  isHydrated: !initialSession.accessToken,
  sessionVersion: 0,
  setSession: (session) => {
    rememberSignedIn();
    persist(session);
    set({ ...session, isHydrated: true, sessionVersion: get().sessionVersion + 1 });
  },
  setAccessToken: (accessToken, refreshToken) => {
    const next = { accessToken, refreshToken: refreshToken ?? get().refreshToken, user: get().user };
    persist(next);
    set({ accessToken, refreshToken: next.refreshToken });
  },
  updateUser: (patch) => {
    const currentUser = get().user;
    if (!currentUser) return;
    const user = { ...currentUser, ...patch };
    const next = { accessToken: get().accessToken, refreshToken: get().refreshToken, user };
    persist(next);
    set({ user });
  },
  clearSession: () => {
    clearBrandStorage(localStorage, STORAGE_KEY);
    set({ accessToken: null, refreshToken: null, user: null, isHydrated: true, sessionVersion: get().sessionVersion + 1 });
  },
}));

/** Apply a sign-in or logout made in another tab without writing it back. */
export function reloadStoredSession(): void {
  const session = loadPersisted();
  const current = useAuthStore.getState();
  const sameAccount = Boolean(session.accessToken && current.accessToken && session.user?.userId && session.user.userId === current.user?.userId);
  useAuthStore.setState({
    ...session,
    isHydrated: sameAccount ? current.isHydrated : !session.accessToken,
    sessionVersion: current.sessionVersion + (sameAccount ? 0 : 1),
  });
}
