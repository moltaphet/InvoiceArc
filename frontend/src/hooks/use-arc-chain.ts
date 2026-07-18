"use client";

/**
 * Back-compat wrapper around `useWallet` for create/pay flows.
 */
import { useWallet } from "@/hooks/use-wallet";

export type ArcChainStatus =
  | "disconnected"
  | "wrong_network"
  | "connected"
  | "reconnecting"
  | "connecting";

export function useArcChain() {
  const w = useWallet();

  const status: ArcChainStatus =
    w.status === "hydrating"
      ? "disconnected"
      : w.status === "wrong_network"
        ? "wrong_network"
        : w.status === "connecting"
          ? "connecting"
          : w.status === "reconnecting"
            ? "reconnecting"
            : w.status === "connected"
              ? "connected"
              : "disconnected";

  return {
    address: w.address,
    isConnected: w.isConnected,
    isConnecting: w.isConnecting,
    isReconnecting: w.isReconnecting,
    connector: w.connector,
    chainId: w.chainId,
    status,
    isArcNetwork: w.isArcNetwork,
    isWrongNetwork: w.isWrongNetwork,
    isSwitching: w.isSwitching,
    switchError: w.error,
    switchToArc: w.switchToArc,
    ensureArcChain: w.ensureArcChain,
    addAndSwitchToArc: w.switchToArc,
    resetSwitch: w.clearError,
    disconnect: () => {
      void w.disconnectWallet();
    },
    disconnectAsync: w.disconnectWallet,
    isDisconnecting: w.isDisconnecting,
    balance: w.balanceValue !== undefined
      ? {
          value: w.balanceValue,
          symbol: "USDC",
          decimals: 18,
          formatted: w.balanceUsdc,
        }
      : undefined,
    balanceValue: w.balanceValue,
    balanceSymbol: "USDC" as const,
    balanceFormatted: w.balanceUsdc,
    isBalanceLoading: w.isBalanceLoading,
    isBalanceError: false,
    refetchBalance: w.refetchBalance,
    arcChainId: w.arcChainId,
    arcChainName: w.arcChainName,
  };
}
