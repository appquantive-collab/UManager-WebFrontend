type BrowserStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// Read old installations once; all current writes use the VoiceMunshi name.
const LEGACY_PREFIX = "umanager.";
const CURRENT_PREFIX = "voicemunshi.";

function legacyKey(key: string): string {
  if (!key.startsWith(CURRENT_PREFIX)) throw new Error("Expected a VoiceMunshi storage key");
  return LEGACY_PREFIX + key.slice(CURRENT_PREFIX.length);
}

export function readBrandStorage(storage: BrowserStorage, key: string): string | null {
  const previous = legacyKey(key);
  const current = storage.getItem(key);
  const value = current ?? storage.getItem(previous);
  if (value !== null) {
    try {
      if (current === null) storage.setItem(key, value);
      storage.removeItem(previous);
    } catch {
      // A full/unavailable store must not discard a still-readable session.
    }
  }
  return value;
}

export function clearBrandStorage(storage: BrowserStorage, key: string): void {
  for (const candidate of [key, legacyKey(key)]) {
    try { storage.removeItem(candidate); } catch { /* Sign-out still clears memory. */ }
  }
}
