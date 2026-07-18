import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** SSR-safe placeholder that matches WalletButton layout (avoids CLS). */
export function WalletButtonSkeleton({
  className,
  fullWidth,
}: {
  className?: string;
  fullWidth?: boolean;
}) {
  return (
    <button
      type="button"
      disabled
      aria-hidden
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 text-sm text-white/50",
        fullWidth && "w-full",
        className,
      )}
    >
      <Loader2 className="h-4 w-4 animate-spin opacity-60" />
      <span className="hidden sm:inline">Wallet</span>
    </button>
  );
}
