"use client";

import dynamic from "next/dynamic";
import { WalletButtonSkeleton } from "@/components/WalletButtonSkeleton";
import type { WalletButtonProps } from "@/components/WalletButton";

/**
 * Hydration-safe wallet entry used by pages.
 * Dynamic import with ssr:false so server HTML is only the skeleton.
 */
const WalletButtonDynamic = dynamic(
  () => import("@/components/WalletButton").then((m) => m.WalletButton),
  {
    ssr: false,
    loading: () => <WalletButtonSkeleton />,
  },
);

export function WalletConnect(props: WalletButtonProps) {
  return <WalletButtonDynamic {...props} />;
}

export const WalletButton = WalletConnect;
export const WalletDropdown = WalletConnect;
export const WalletConnectButton = WalletConnect;
export const ConnectWallet = WalletConnect;
export const ConnectButton = WalletConnect;

export type { WalletButtonProps, WalletButtonProps as WalletConnectProps };
