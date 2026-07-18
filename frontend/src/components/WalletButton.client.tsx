"use client";

import dynamic from "next/dynamic";
import { WalletButtonSkeleton } from "@/components/WalletButtonSkeleton";
import type { WalletButtonProps } from "@/components/WalletButton";

/**
 * Client-only WalletButton — never rendered on the server.
 * Use this from layouts/nav so SSR HTML is only the skeleton.
 */
export const WalletButtonClient = dynamic(
  () =>
    import("@/components/WalletButton").then((m) => m.WalletButton),
  {
    ssr: false,
    loading: () => <WalletButtonSkeleton />,
  },
);

/** Drop-in with props forwarded after client load. */
export function WalletButton(props: WalletButtonProps) {
  return <WalletButtonClient {...props} />;
}

export default WalletButton;
