import clsx from "clsx";
import { BrandIcon } from "./BrandIcon";

/** VoiceMunshi logo: the round Munshi badge and the two-tone wordmark. */
export function BrandMark({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={clsx("flex min-w-0 items-center gap-2", className)}>
      <BrandIcon width={32} height={32} className="h-8 w-8" />
      {compact ? null : (
        <span className="truncate text-[1.1875rem] font-extrabold tracking-tight">
          <span className="text-text">Voice</span>
          <span className="text-primary">Munshi</span>
        </span>
      )}
    </span>
  );
}
