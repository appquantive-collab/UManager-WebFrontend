/**
 * The browser's Contact Picker (Chrome and Samsung Internet on Android). It shows
 * the phone's own contact list and hands over only the one contact the user taps;
 * desktop browsers don't have it, so callers hide their button there.
 */
export interface PickedContact {
  name: string;
  /** 10-digit Indian mobile when the number is one, otherwise the digits as saved. */
  phone: string;
}

type ContactsManager = {
  select(properties: string[], options?: { multiple?: boolean }): Promise<{ name?: string[]; tel?: string[] }[]>;
};

function manager(): ContactsManager | null {
  if (typeof navigator === "undefined") return null;
  const contacts = (navigator as Navigator & { contacts?: ContactsManager }).contacts;
  return contacts && typeof contacts.select === "function" ? contacts : null;
}

export const canPickContact = () => manager() !== null;

/** Saved numbers come as "+91 98765-43210", "098765 43210" …; keep the 10 digits. */
export function contactPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

/** Null when the user backs out or the contact has no number. */
export async function pickContact(): Promise<PickedContact | null> {
  const contacts = manager();
  if (!contacts) return null;
  const [picked] = await contacts.select(["name", "tel"], { multiple: false });
  const tel = picked?.tel?.find(Boolean);
  if (!tel) return null;
  return { name: (picked.name?.find(Boolean) ?? "").trim(), phone: contactPhone(tel) };
}
