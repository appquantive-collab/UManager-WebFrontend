import { Search, X } from "lucide-react";
import { forwardRef, useRef, useState, type InputHTMLAttributes } from "react";
import { useTranslation } from "react-i18next";
import clsx from "clsx";

/**
 * Search box. \`className\` sizes the whole box (e.g. "w-full sm:w-72"); without it
 * the box stretches to fill its row. The input always fills the box.
 */
export const SearchInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function SearchInput({ className, value, defaultValue, onChange, ...props }, ref) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uncontrolledValue, setUncontrolledValue] = useState(String(defaultValue ?? ""));
  const hasValue = String(value ?? uncontrolledValue).length > 0;
  return (
    <div data-search-field className={clsx("group flex h-12 w-full min-w-0 items-center gap-3 rounded-xl border border-border bg-surface px-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.025)] transition-[border-color,box-shadow] hover:border-border-strong focus-within:border-primary/35 focus-within:ring-2 focus-within:ring-primary/5", className ?? "flex-1")}>
      <Search size={18} strokeWidth={1.8} className="pointer-events-none shrink-0 text-text-muted group-focus-within:text-primary" aria-hidden="true" />
      <input
        type="search"
        {...props}
        ref={element => { inputRef.current = element; if (typeof ref === "function") ref(element); else if (ref) ref.current = element; }}
        value={value}
        defaultValue={defaultValue}
        aria-label={props["aria-label"] ?? props.placeholder ?? t("common.search")}
        onChange={event => { setUncontrolledValue(event.target.value); onChange?.(event); }}
        className="h-full w-full min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-base leading-normal text-text caret-primary outline-none placeholder:font-normal placeholder:text-text-muted sm:text-sm [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
      />
      {hasValue ? <button type="button" disabled={props.disabled} aria-label={t("search.clear")} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-muted outline-none hover:bg-surface-muted hover:text-text focus-visible:ring-2 focus-visible:ring-primary/40" onClick={() => {
        const input = inputRef.current;
        if (!input) return;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, "");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        setUncontrolledValue("");
        input.focus();
      }}><X size={16} aria-hidden="true" /></button> : null}
    </div>
  );
});
