import { create } from "zustand";

/**
 * A new business's first visit to Munshi: Munshi asks for products, customers
 * and suppliers ("greet"), then the three-step popup opens ("open").
 * Once closed it never comes back for that business on this device.
 */
type Phase = "idle" | "greet" | "open" | "closed";

const KEY = "voicemunshi.starter-setup.v1";

export function starterSetupDone(tenantId: string): boolean {
  try {
    return localStorage.getItem(`${KEY}.${tenantId}`) === "done";
  } catch {
    return true;
  }
}

function markDone(tenantId: string) {
  try {
    localStorage.setItem(`${KEY}.${tenantId}`, "done");
  } catch {
    // Private mode: it may show again on the next visit; harmless.
  }
}

interface StarterSetupState {
  phase: Phase;
  tenantId: string | null;
  /** Closed with "Done" (true) or closed / skipped (false): Munshi answers accordingly. */
  finished: boolean;
  /** Munshi already answered the close, so a remount of the chat doesn't repeat it. */
  replied: boolean;
  start: (tenantId: string) => void;
  open: () => void;
  close: (finished?: boolean) => void;
}

export const useStarterSetupStore = create<StarterSetupState>((set, get) => ({
  phase: "idle",
  tenantId: null,
  finished: false,
  replied: false,
  start: (tenantId) => {
    if (get().phase !== "idle") return;
    set({ phase: "greet", tenantId });
  },
  open: () => {
    if (get().phase === "greet") set({ phase: "open" });
  },
  close: (finished = false) => {
    const { tenantId, phase } = get();
    if (phase !== "open") return;
    if (tenantId) markDone(tenantId);
    set({ phase: "closed", finished });
  },
}));
