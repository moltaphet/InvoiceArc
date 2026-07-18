"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Network } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useWallet } from "@/hooks/use-wallet";
import { arcTestnet } from "@/lib/contracts/config";

/**
 * When the wallet is on the wrong chain, show a banner and a confirmation
 * dialog to switch to Arc Testnet (user-approved automatic switch).
 */
export function NetworkGuard() {
  const {
    mounted,
    isWrongNetwork,
    isSwitching,
    switchToArc,
    chainId,
    arcChainId,
    arcChainName,
  } = useWallet();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [prompted, setPrompted] = useState(false);

  // Open confirm dialog once when wrong network is first detected.
  useEffect(() => {
    if (!mounted || !isWrongNetwork) {
      setPrompted(false);
      setConfirmOpen(false);
      return;
    }
    if (!prompted) {
      setConfirmOpen(true);
      setPrompted(true);
    }
  }, [mounted, isWrongNetwork, prompted]);

  if (!mounted || !isWrongNetwork) return null;

  const onConfirmSwitch = async () => {
    try {
      await switchToArc();
      setConfirmOpen(false);
      toast.success(`Connected to ${arcChainName}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Switch failed");
    }
  };

  return (
    <>
      <div
        className="border-b border-amber-400/25 bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-orange-500/10 px-4 py-2.5"
        role="alert"
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 sm:flex-row">
          <div className="flex items-start gap-2 text-center text-sm text-amber-50/95 sm:text-left">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p>
              <span className="font-medium">Wrong network.</span> InvoiceArc
              requires {arcChainName} (ID {arcChainId}
              {chainId ? `, wallet is on ${chainId}` : ""}). Native token is{" "}
              <span className="font-semibold text-cyan-200">USDC</span>.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setConfirmOpen(true)}
            disabled={isSwitching}
            className="shrink-0 gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/20 text-amber-50 hover:bg-amber-400/30"
          >
            {isSwitching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Network className="h-3.5 w-3.5" />
            )}
            Switch network
          </Button>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="glass-card max-w-md border-white/10 bg-[var(--arc-navy)] text-white sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              Switch to Arc Testnet?
            </DialogTitle>
            <DialogDescription className="text-white/50">
              Your wallet will prompt you to approve a network switch (or add
              Arc if it is missing). Gas fees are paid in{" "}
              <span className="text-cyan-300">USDC</span>.
            </DialogDescription>
          </DialogHeader>

          <dl className="space-y-2 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm">
            <Row label="Network" value={arcTestnet.name} />
            <Row label="Chain ID" value={String(arcTestnet.id)} />
            <Row label="Currency" value="USDC" />
            <Row
              label="RPC"
              value={arcTestnet.rpcUrls.default.http[0]}
              mono
            />
          </dl>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              className="rounded-full border-white/15 bg-white/5"
            >
              Not now
            </Button>
            <Button
              type="button"
              onClick={onConfirmSwitch}
              disabled={isSwitching}
              className="btn-arc rounded-full"
            >
              {isSwitching ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Waiting for wallet…
                </>
              ) : (
                "Switch to Arc"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Row({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-white/40">{label}</dt>
      <dd
        className={
          mono
            ? "max-w-[60%] break-all text-right font-mono text-xs text-white/80"
            : "text-right text-white/85"
        }
      >
        {value}
      </dd>
    </div>
  );
}
