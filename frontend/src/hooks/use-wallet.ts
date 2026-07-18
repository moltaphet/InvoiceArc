"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  useAccount,
  useBalance,
  useConnect,
  useDisconnect,
  useSwitchChain,
  useConfig,
  useConnections,
  type Connector,
} from "wagmi";
import { disconnect as disconnectAction, getWalletClient } from "wagmi/actions";
import { numberToHex, type Address } from "viem";
import {
  ARC_CHAIN_ID,
  ARC_RPC_URL,
  arcTestnet,
} from "@/lib/contracts/config";
import { formatUsdc, friendlyError, shortenAddress } from "@/lib/format";

export type WalletStatus =
  | "hydrating"
  | "disconnected"
  | "connecting"
  | "reconnecting"
  | "disconnecting"
  | "wrong_network"
  | "connected";

export interface UseWalletResult {
  mounted: boolean;
  status: WalletStatus;
  address: Address | undefined;
  shortAddress: string;
  isConnected: boolean;
  isConnecting: boolean;
  isReconnecting: boolean;
  isDisconnecting: boolean;
  connector: Connector | undefined;
  chainId: number | undefined;
  isArcNetwork: boolean;
  isWrongNetwork: boolean;
  isSwitching: boolean;
  balanceUsdc: string;
  balanceValue: bigint | undefined;
  isBalanceLoading: boolean;
  connectors: readonly Connector[];
  connectWallet: (connector: Connector) => Promise<void>;
  disconnectWallet: () => Promise<void>;
  switchToArc: () => Promise<void>;
  ensureArcChain: () => Promise<void>;
  copyAddress: () => Promise<boolean>;
  refetchBalance: () => void;
  arcChainId: number;
  arcChainName: string;
  error: string | null;
  clearError: () => void;
}

function getErrorMessage(err: unknown): string {
  if (!err) return "Something went wrong";
  const raw = friendlyError(err);
  const lower = raw.toLowerCase();
  if (
    lower.includes("user rejected") ||
    lower.includes("user denied") ||
    lower.includes("rejected the request") ||
    lower.includes("denied request")
  ) {
    return "Request rejected in wallet";
  }
  if (lower.includes("already pending") || lower.includes("request already")) {
    return "A wallet request is already open — check your wallet extension";
  }
  if (lower.includes("provider not found") || lower.includes("no provider")) {
    return "No wallet detected. Install MetaMask or another Web3 wallet";
  }
  return raw;
}

/**
 * Clear wagmi persistence so reconnectOnMount does not resurrect the session.
 */
async function clearWalletStorage(
  storage: { removeItem: (key: string) => void | Promise<void> } | null | undefined,
) {
  if (!storage) return;
  const keys = [
    "recentConnectorId",
    "connected",
    "walletconnect",
    // injected shim flags (various connector ids)
    "injected.disconnected",
    "metaMaskSDK.disconnected",
    "com.coinbase.wallet.disconnected",
  ];
  await Promise.allSettled(keys.map((k) => Promise.resolve(storage.removeItem(k))));
}

/**
 * Single source of truth for wallet connection, Arc network, and USDC balance.
 */
export function useWallet(): UseWalletResult {
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const config = useConfig();
  const connections = useConnections();

  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    address,
    isConnected,
    isConnecting,
    isReconnecting,
    connector,
    chainId: accountChainId,
  } = useAccount();

  const { connectors, connectAsync, isPending: isConnectPending } = useConnect();
  const { disconnectAsync, disconnect } = useDisconnect();
  const { switchChainAsync, isPending: isSwitching } = useSwitchChain();

  const chainId = accountChainId;
  const isArcNetwork = Boolean(isConnected && chainId === ARC_CHAIN_ID);
  const isWrongNetwork = Boolean(
    isConnected && chainId !== undefined && chainId !== ARC_CHAIN_ID,
  );

  const {
    data: balance,
    isLoading: isBalanceLoading,
    refetch: refetchBalanceQuery,
  } = useBalance({
    address,
    chainId: ARC_CHAIN_ID,
    query: {
      enabled: Boolean(mounted && address && isConnected && !isDisconnecting),
      refetchInterval: 12_000,
    },
  });

  const status: WalletStatus = useMemo(() => {
    if (!mounted) return "hydrating";
    if (isDisconnecting) return "disconnecting";
    if (isReconnecting) return "reconnecting";
    if (isConnecting || isConnectPending) return "connecting";
    if (!isConnected) return "disconnected";
    if (isWrongNetwork) return "wrong_network";
    return "connected";
  }, [
    mounted,
    isDisconnecting,
    isReconnecting,
    isConnecting,
    isConnectPending,
    isConnected,
    isWrongNetwork,
  ]);

  const addArcChain = useCallback(async () => {
    const walletClient = await getWalletClient(config, {
      chainId: chainId ?? ARC_CHAIN_ID,
    });

    const ethereum =
      typeof window !== "undefined"
        ? (
            window as Window & {
              ethereum?: { request: (args: unknown) => Promise<unknown> };
            }
          ).ethereum
        : undefined;

    const params = {
      chainId: numberToHex(ARC_CHAIN_ID),
      chainName: arcTestnet.name,
      nativeCurrency: {
        name: arcTestnet.nativeCurrency.name,
        symbol: "USDC",
        decimals: 18,
      },
      rpcUrls: [ARC_RPC_URL],
      blockExplorerUrls: [arcTestnet.blockExplorers.default.url],
    };

    if (walletClient) {
      await walletClient.request({
        method: "wallet_addEthereumChain",
        params: [params],
      });
      return;
    }

    if (ethereum?.request) {
      await ethereum.request({
        method: "wallet_addEthereumChain",
        params: [params],
      });
      return;
    }

    throw new Error("No wallet available to add Arc Testnet");
  }, [chainId, config]);

  const switchToArc = useCallback(async () => {
    setError(null);
    if (!isConnected) {
      const msg = "Connect your wallet first";
      setError(msg);
      throw new Error(msg);
    }
    if (chainId === ARC_CHAIN_ID) return;

    try {
      await switchChainAsync({ chainId: ARC_CHAIN_ID });
    } catch (switchErr) {
      try {
        await addArcChain();
        try {
          await switchChainAsync({ chainId: ARC_CHAIN_ID });
        } catch {
          // already on Arc after add
        }
      } catch (addErr) {
        const msg = getErrorMessage(addErr) || getErrorMessage(switchErr);
        setError(msg);
        throw new Error(msg);
      }
    }
  }, [addArcChain, chainId, isConnected, switchChainAsync]);

  const ensureArcChain = useCallback(async () => {
    if (!isConnected) throw new Error("Connect your wallet first");
    if (chainId === ARC_CHAIN_ID) return;
    await switchToArc();
  }, [chainId, isConnected, switchToArc]);

  const connectWallet = useCallback(
    async (target: Connector) => {
      setError(null);
      setIsDisconnecting(false);
      try {
        await connectAsync({
          connector: target,
          chainId: ARC_CHAIN_ID,
        });
      } catch (err) {
        const msg = getErrorMessage(err);
        const isReject =
          msg.toLowerCase().includes("rejected") ||
          msg.toLowerCase().includes("denied");

        if (isReject) {
          setError(msg);
          throw new Error(msg);
        }

        try {
          await connectAsync({ connector: target });
          try {
            await switchChainAsync({ chainId: ARC_CHAIN_ID });
          } catch {
            try {
              await addArcChain();
            } catch {
              // User can switch via UI
            }
          }
        } catch (retryErr) {
          const retryMsg = getErrorMessage(retryErr);
          setError(retryMsg);
          throw new Error(retryMsg);
        }
      }
    },
    [addArcChain, connectAsync, switchChainAsync],
  );

  /**
   * Fully disconnect: every active connector + clear persistence.
   * Injected wallets often "reconnect" unless storage is cleared and
   * all connections are torn down.
   */
  const disconnectWallet = useCallback(async () => {
    setError(null);
    setIsDisconnecting(true);

    try {
      // 1) Disconnect every active connection (not only current)
      const active = connections.length
        ? connections
        : connector
          ? [{ connector }]
          : [];

      if (active.length > 0) {
        await Promise.allSettled(
          active.map(({ connector: c }) =>
            disconnectAsync({ connector: c }).catch(() =>
              disconnectAction(config, { connector: c }),
            ),
          ),
        );
      } else {
        // Fallback: default disconnect (current connection)
        try {
          await disconnectAsync();
        } catch {
          disconnect();
        }
      }

      // 2) Hard-clear config state if anything remains
      if (config.state.connections.size > 0) {
        const remaining = [...config.state.connections.values()];
        await Promise.allSettled(
          remaining.map((c) =>
            disconnectAction(config, { connector: c.connector }),
          ),
        );
      }

      // 3) Force disconnected status (covers connectors that no-op)
      config.setState((state) => ({
        ...state,
        connections: new Map(),
        current: null,
        status: "disconnected",
      }));

      // 4) Prevent reconnectOnMount / multiInjected rediscovery
      await clearWalletStorage(config.storage);

      // Also clear app-prefixed storage keys used by createStorage
      try {
        if (typeof window !== "undefined") {
          const prefix = "invoicearc.wallet";
          const toRemove: string[] = [];
          for (let i = 0; i < window.localStorage.length; i++) {
            const key = window.localStorage.key(i);
            if (key && (key === prefix || key.startsWith(`${prefix}.`))) {
              toRemove.push(key);
            }
          }
          toRemove.forEach((k) => window.localStorage.removeItem(k));
        }
      } catch {
        // ignore storage access errors
      }
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      // Still force UI disconnect so the user is not stuck
      config.setState((state) => ({
        ...state,
        connections: new Map(),
        current: null,
        status: "disconnected",
      }));
      throw new Error(msg);
    } finally {
      // Small delay so UI can animate; clear local disconnecting flag
      setTimeout(() => setIsDisconnecting(false), 150);
    }
  }, [config, connections, connector, disconnect, disconnectAsync]);

  const copyAddress = useCallback(async () => {
    if (!address) return false;
    try {
      await navigator.clipboard.writeText(address);
      return true;
    } catch {
      return false;
    }
  }, [address]);

  // Until mounted, expose disconnected state so SSR + first client paint match
  const effectiveConnected = mounted && isConnected && !isDisconnecting;

  return {
    mounted,
    status: mounted ? status : "hydrating",
    address: effectiveConnected ? address : undefined,
    shortAddress:
      effectiveConnected && address ? shortenAddress(address, 4) : "",
    isConnected: effectiveConnected,
    isConnecting: isConnecting || isConnectPending,
    isReconnecting,
    isDisconnecting,
    connector: effectiveConnected ? connector : undefined,
    chainId: effectiveConnected ? chainId : undefined,
    isArcNetwork: effectiveConnected && isArcNetwork,
    isWrongNetwork: effectiveConnected && isWrongNetwork,
    isSwitching,
    balanceUsdc:
      effectiveConnected && balance ? formatUsdc(balance.value) : "0.00",
    balanceValue: effectiveConnected ? balance?.value : undefined,
    isBalanceLoading: effectiveConnected && isBalanceLoading,
    connectors,
    connectWallet,
    disconnectWallet,
    switchToArc,
    ensureArcChain,
    copyAddress,
    refetchBalance: () => {
      void refetchBalanceQuery();
    },
    arcChainId: ARC_CHAIN_ID,
    arcChainName: arcTestnet.name,
    error,
    clearError: () => setError(null),
  };
}
