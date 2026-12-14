import { BookUser } from "lucide-react";
import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { canPickContact, pickContact, type PickedContact } from "../../lib/contact-picker";

/** Contact-book icon next to a phone box. Renders nothing where the browser can't open contacts. */
export function ContactPickButton({ onPick, className }: { onPick: (contact: PickedContact) => void; className?: string }) {
  const { t } = useTranslation();
  if (!canPickContact()) return null;
  return (
    <button
      type="button"
      onClick={() => {
        pickContact()
          .then((contact) => contact && onPick(contact))
          .catch(() => undefined);
      }}
      aria-label={t("contactPick.open")}
      title={t("contactPick.open")}
      className={clsx(
        "flex shrink-0 items-center justify-center px-3 text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className
      )}
    >
      <BookUser size={18} aria-hidden="true" />
    </button>
  );
}
