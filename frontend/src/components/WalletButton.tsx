"use client";

import { useEffect, useMemo, useState } from "react";
import {
  useAccount,
  useBalance,
  useConnect,
  useDisconnect,
  useConfig,
  useConnections,
  type Connector,
} from "wagmi";
import { disconnect as coreDisconnect } from "wagmi/actions";
import {
  Wallet,
  ChevronDown,
  LogOut,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  Loader2,
  Network,
} from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ARC_CHAIN_ID,
  EXPLORER_ADDRESS,
  arcTestnet,
} from "@/lib/contracts/config";
import { formatUsdc, shortenAddress } from "@/lib/format";
import { cn } from "@/lib/utils";
import { WalletButtonSkeleton } from "@/components/WalletButtonSkeleton";

export interface WalletButtonProps {
  className?: string;
  fullWidth?: boolean;
}

/**
 * Pill wallet control for Arc Testnet.
 *
 * Hydration-safe: `mounted` is always `false` on the server and on the first
 * client paint, then flipped in useEffect so SSR HTML matches hydration.
 * Prefer importing via `@/components/WalletButton.client` (dynamic, ssr:false)
 * from Server Components.
 */
export function WalletButton({ className, fullWidth }: WalletButtonProps) {
  // CRITICAL: start false on BOTH server and client — never use typeof window here
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const config = useConfig();
  const connections = useConnections();
  const { address, isConnected, isConnecting, isReconnecting, chainId, connector } =
    useAccount();
  const { connectors, connectAsync, isPending: isConnectPending } = useConnect();
  const { disconnect, disconnectAsync } = useDisconnect();

  // Defer balance reads until after mount (avoids SSR/client query divergence)
  const { data: balance, isLoading: isBalanceLoading } = useBalance({
    address,
    chainId: ARC_CHAIN_ID,
    query: { enabled: Boolean(mounted && address && isConnected) },
  });

  const [connectOpen, setConnectOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  const isBusy = isConnecting || isConnectPending || isReconnecting;
  const isWrongNetwork =
    mounted && isConnected && chainId !== undefined && chainId !== ARC_CHAIN_ID;
  // Until mounted, always render the disconnected placeholder (matches SSR)
  const showConnected =
    mounted && isConnected && Boolean(address) && !isDisconnecting;

  const uniqueConnectors = useMemo(() => {
    const seen = new Set<string>();
    return connectors.filter((c) => {
      if (seen.has(c.uid) || seen.has(c.id)) return false;
      seen.add(c.uid);
      seen.add(c.id);
      return true;
    });
  }, [connectors]);

  const clearStorage = () => {
    try {
      if (typeof window === "undefined") return;
      const prefix = "invoicearc.wallet";
      const keys: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && (k === prefix || k.startsWith(`${prefix}.`))) keys.push(k);
      }
      keys.forEach((k) => window.localStorage.removeItem(k));
      // Common wagmi keys
      ["wagmi.store", "wagmi.recentConnectorId", "recentConnectorId"].forEach(
        (k) => window.localStorage.removeItem(k),
      );
    } catch {
      // ignore
    }
  };

  const handleConnect = async (c: Connector) => {
    setBusyId(c.uid);
    try {
      try {
        await connectAsync({ connector: c, chainId: ARC_CHAIN_ID });
      } catch {
        await connectAsync({ connector: c });
      }
      setConnectOpen(false);
      toast.success("Wallet connected");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Connection failed";
      if (/reject|denied/i.test(msg)) {
        toast.error("Connection rejected in wallet");
      } else {
        toast.error(msg);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCopy = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      toast.success("Address copied");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy address");
    }
  };

  /**
   * Hard disconnect: all connectors + storage + forced state.
   * Uses both useDisconnect().disconnect and core action for reliability.
   */
  const handleDisconnect = async () => {
    setMenuOpen(false);
    setIsDisconnecting(true);

    try {
      const list =
        connections.length > 0
          ? connections.map((c) => c.connector)
          : connector
            ? [connector]
            : [];

      if (list.length > 0) {
        await Promise.allSettled(
          list.map((c) =>
            disconnectAsync({ connector: c }).catch(() =>
              coreDisconnect(config, { connector: c }),
            ),
          ),
        );
      } else {
        // Synchronous path — always clears current connection in wagmi v2
        disconnect();
        try {
          await disconnectAsync();
        } catch {
          // already disconnected
        }
      }

      // Force clean slate if anything lingers
      if (config.state.connections.size > 0) {
        await Promise.allSettled(
          [...config.state.connections.values()].map((c) =>
            coreDisconnect(config, { connector: c.connector }),
          ),
        );
      }

      config.setState((s) => ({
        ...s,
        connections: new Map(),
        current: null,
        status: "disconnected",
      }));

      clearStorage();
      await config.storage?.removeItem("recentConnectorId");

      toast.success("Wallet disconnected");
    } catch (err) {
      // Still force UI out of connected state
      config.setState((s) => ({
        ...s,
        connections: new Map(),
        current: null,
        status: "disconnected",
      }));
      clearStorage();
      toast.message(
        err instanceof Error ? err.message : "Wallet disconnected",
      );
    } finally {
      window.setTimeout(() => setIsDisconnecting(false), 100);
    }
  };

  // Server + first client paint: identical skeleton (no wallet state)
  if (!mounted) {
    return <WalletButtonSkeleton className={className} fullWidth={fullWidth} />;
  }

  if (isDisconnecting) {
    return (
      <button
        type="button"
        disabled
        className={cn(
          pillBase,
          "cursor-wait opacity-80",
          fullWidth && "w-full",
          className,
        )}
      >
        <Loader2 className="h-4 w-4 animate-spin text-white/70" />
        <span className="text-white/70">Disconnecting…</span>
      </button>
    );
  }

  // —— Not connected ——
  if (!showConnected) {
    return (
      <>
        <button
          type="button"
          onClick={() => setConnectOpen(true)}
          disabled={isBusy}
          className={cn(
            "btn-arc inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold shadow-lg shadow-cyan-500/20 transition active:scale-[0.98] disabled:opacity-60",
            fullWidth && "w-full",
            className,
          )}
        >
          {isBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Wallet className="h-4 w-4" />
          )}
          {isBusy ? "Connecting…" : "Connect Wallet"}
        </button>

        <ConnectDialog
          open={connectOpen}
          onOpenChange={setConnectOpen}
          connectors={uniqueConnectors}
          busyId={busyId}
          onConnect={handleConnect}
        />
      </>
    );
  }

  // —— Connected (incl. wrong network) ——
  const short = shortenAddress(address!, 4);
  const balanceLabel = isBalanceLoading
    ? "…"
    : balance
      ? `${formatUsdc(balance.value)} USDC`
      : "0.00 USDC";

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen} modal={false}>
      {/*
        Use a native <button> as trigger (no asChild + Button nesting).
        Nested Slot composition with the new radix-ui package was preventing
        the menu from opening reliably.
      */}
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Wallet menu"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className={cn(
            pillBase,
            "hover:border-cyan-400/40 hover:bg-white/[0.08]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40",
            "data-[state=open]:border-cyan-400/40 data-[state=open]:bg-white/[0.08]",
            isWrongNetwork &&
              "border-amber-400/40 bg-amber-400/10 hover:border-amber-400/50",
            fullWidth && "w-full justify-between",
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                "h-2 w-2 shrink-0 rounded-full",
                isWrongNetwork
                  ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]"
                  : "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]",
              )}
            />
            {isWrongNetwork && (
              <AlertTriangle className="hidden h-3.5 w-3.5 shrink-0 text-amber-300 sm:block" />
            )}
            <span className="truncate font-mono text-sm tracking-tight text-white">
              {short}
            </span>
          </span>

          <span className="flex shrink-0 items-center gap-1.5">
            <span className="hidden tabular-nums text-xs text-cyan-300/90 sm:inline">
              {balanceLabel}
            </span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 text-white/50 transition-transform duration-200",
                menuOpen && "rotate-180",
              )}
            />
          </span>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={10}
        collisionPadding={12}
        className={cn(
          // High z-index above sticky header (z-50)
          "z-[200] w-[min(18rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl p-0",
          "border border-white/10 bg-[var(--arc-navy)] text-white shadow-2xl shadow-black/50",
          "backdrop-blur-xl",
          // Force visible open state (works with both data-state and data-open)
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
        )}
      >
        {/* Account summary */}
        <DropdownMenuLabel className="space-y-3 p-4 font-normal">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-white/40">
                Connected
              </p>
              <p className="mt-1 break-all font-mono text-sm text-white">
                {`${address!.slice(0, 8)}…${address!.slice(-6)}`}
              </p>
              {connector?.name && (
                <p className="mt-0.5 text-[11px] text-white/35">
                  via {connector.name}
                </p>
              )}
            </div>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1",
                isWrongNetwork
                  ? "bg-amber-400/15 text-amber-200 ring-amber-400/30"
                  : "bg-emerald-400/15 text-emerald-300 ring-emerald-400/30",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isWrongNetwork ? "bg-amber-400" : "bg-emerald-400",
                )}
              />
              {isWrongNetwork ? "Wrong net" : "Online"}
            </span>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-[11px] text-white/40">Balance</p>
            <p className="mt-0.5 font-display text-xl font-semibold tabular-nums text-white">
              {isBalanceLoading ? "…" : balance ? formatUsdc(balance.value) : "0.00"}
              <span className="ml-1.5 text-sm font-medium text-cyan-300/85">
                USDC
              </span>
            </p>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-white/35">
              <Network className="h-3 w-3" />
              {arcTestnet.name} · {arcTestnet.id}
            </p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="bg-white/10" />

        <div className="flex flex-col gap-0.5 p-1.5">
          <DropdownMenuItem
            className="cursor-pointer gap-2.5 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:bg-white/10 focus:text-white data-[highlighted]:bg-white/10"
            onSelect={() => {
              void handleCopy();
            }}
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-400" />
            ) : (
              <Copy className="h-4 w-4 text-white/70" />
            )}
            Copy Address
          </DropdownMenuItem>

          <DropdownMenuItem
            className="cursor-pointer gap-2.5 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:bg-white/10 focus:text-white data-[highlighted]:bg-white/10"
            onSelect={() => {
              window.open(EXPLORER_ADDRESS(address!), "_blank", "noopener,noreferrer");
            }}
          >
            <ExternalLink className="h-4 w-4 text-white/70" />
            View on Arcscan
          </DropdownMenuItem>
        </div>

        <DropdownMenuSeparator className="bg-white/10" />

        <div className="p-1.5 pb-2">
          <DropdownMenuItem
            className={cn(
              "cursor-pointer gap-2.5 rounded-xl px-3 py-2.5 text-sm outline-none",
              "text-red-400 focus:bg-red-500/15 focus:text-red-300",
              "data-[highlighted]:bg-red-500/15 data-[highlighted]:text-red-300",
            )}
            onSelect={(event) => {
              // Let the menu close, then disconnect on next tick
              event.preventDefault();
              setMenuOpen(false);
              window.setTimeout(() => {
                void handleDisconnect();
              }, 0);
            }}
          >
            <LogOut className="h-4 w-4" />
            Disconnect Wallet
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const pillBase =
  "glass-card inline-flex h-10 max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 text-sm transition-all duration-200";

function ConnectDialog({
  open,
  onOpenChange,
  connectors,
  busyId,
  onConnect,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  connectors: readonly Connector[];
  busyId: string | null;
  onConnect: (c: Connector) => void;
}) {
  // Only evaluate after dialog is open on the client (never during SSR render)
  const [hasInjected, setHasInjected] = useState(false);
  useEffect(() => {
    if (!open) return;
    setHasInjected(
      Boolean((window as Window & { ethereum?: unknown }).ethereum),
    );
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[210] max-w-md border-white/10 bg-[var(--arc-navy)] text-white sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            Connect wallet
          </DialogTitle>
          <DialogDescription className="text-white/50">
            Connect to Arc Testnet. Balances and gas use{" "}
            <span className="text-cyan-300">USDC</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-2">
          {connectors.map((c) => {
            const busy = busyId === c.uid;
            const isInjected = c.id === "injected" || c.type === "injected";
            const disabled = Boolean(busyId) || (isInjected && !hasInjected);

            return (
              <button
                key={c.uid}
                type="button"
                disabled={disabled}
                onClick={() => onConnect(c)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left transition",
                  "hover:border-cyan-400/35 hover:bg-cyan-400/10",
                  "disabled:cursor-not-allowed disabled:opacity-45",
                )}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 ring-1 ring-cyan-400/20">
                  {busy ? (
                    <Loader2 className="h-5 w-5 animate-spin text-cyan-300" />
                  ) : (
                    <Wallet className="h-5 w-5 text-cyan-300" />
                  )}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-medium">
                    {c.name === "Injected" ? "Browser Wallet" : c.name}
                  </span>
                  <span className="block text-xs text-white/40">
                    {isInjected
                      ? hasInjected
                        ? "MetaMask, Rabby, and others"
                        : "No extension detected"
                      : "Connect securely"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default WalletButton;
