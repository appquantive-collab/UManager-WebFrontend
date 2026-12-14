import { forwardRef, type InputHTMLAttributes } from "react";
import clsx from "clsx";
import { ContactPickButton } from "./ContactPickButton";
import type { PickedContact } from "../../lib/contact-picker";

interface PhoneFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  error?: string;
  /** Shows a contact-book icon (on phones whose browser can open contacts). */
  onContact?: (contact: PickedContact) => void;
}

export const PhoneField = forwardRef<HTMLInputElement, PhoneFieldProps>(
  ({ label, error, id, className, onContact, ...props }, ref) => {
    const inputId = id ?? props.name;

    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-sm font-semibold text-text">
          {label}
        </label>
        <div
          className={clsx(
            "flex items-stretch overflow-hidden rounded-lg border bg-surface-variant",
            "transition-colors focus-within:border-primary",
            error ? "border-danger" : "border-transparent"
          )}
        >
          <span className="flex shrink-0 items-center gap-1.5 border-e border-border/60 px-3 text-sm font-medium text-text-muted">
            <span aria-hidden="true">🇮🇳</span>
            +91
          </span>
          <input
            ref={ref}
            id={inputId}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            className={clsx(
              "min-w-0 flex-1 bg-transparent px-3.5 py-2 text-sm text-text outline-none",
              "placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-50",
              className
            )}
            {...props}
          />
          {onContact ? <ContactPickButton onPick={onContact} /> : null}
        </div>
        {error ? <span className="text-xs text-danger">{error}</span> : null}
      </div>
    );
  }
);

PhoneField.displayName = "PhoneField";
