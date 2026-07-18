"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Search, ExternalLink, CheckCircle2 } from "lucide-react";
import { useAccount } from "wagmi";
import { toast } from "sonner";
import { PageHeader, PageShell } from "@/components/layout/page-shell";
import { InvoiceCard } from "@/components/invoice/invoice-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { WalletConnect } from "@/components/WalletConnect";
import { useGetInvoice, usePayInvoice } from "@/hooks/use-invoice-arc";
import { EXPLORER_TX, isContractConfigured } from "@/lib/contracts/config";
import { formatUsdc, friendlyError } from "@/lib/format";
import { useWallet } from "@/hooks/use-wallet";

function PayInvoiceContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id") ?? "";
  const [idInput, setIdInput] = useState(initialId);
  const [lookupId, setLookupId] = useState<bigint | undefined>(
    initialId && /^\d+$/.test(initialId) ? BigInt(initialId) : undefined,
  );

  useEffect(() => {
    if (initialId && /^\d+$/.test(initialId)) {
      setIdInput(initialId);
      setLookupId(BigInt(initialId));
    }
  }, [initialId]);

  const { isConnected } = useAccount();
  const { isArcNetwork, isWrongNetwork } = useWallet();
  const { invoice, isLoading, isFetching, notFound, refetch } =
    useGetInvoice(lookupId);
  const {
    payInvoice,
    isPending,
    isWriting,
    isConfirming,
    isSuccess,
    hash,
    reset: resetPay,
  } = usePayInvoice();

  const onLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = idInput.trim();
    if (!/^\d+$/.test(cleaned) || BigInt(cleaned) <= 0n) {
      toast.error("Enter a valid invoice ID (positive integer).");
      return;
    }
    resetPay();
    setLookupId(BigInt(cleaned));
  };

  const canPay = useMemo(() => {
    return (
      isConnected &&
      isArcNetwork &&
      isContractConfigured &&
      invoice &&
      invoice.status === "unpaid" &&
      !isPending
    );
  }, [isConnected, isArcNetwork, invoice, isPending]);

  const onPay = async () => {
    if (!invoice) return;
    try {
      await payInvoice(invoice.id, invoice.amount);
      toast.success("Payment submitted — waiting for confirmation…");
      setTimeout(() => void refetch(), 2500);
    } catch (err) {
      toast.error(friendlyError(err));
    }
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow="Pay"
        title="Pay invoice"
        description="Look up an invoice by ID and settle the exact amount in native USDC. Funds transfer to the recipient in the same transaction."
      />

      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <form
          onSubmit={onLookup}
          className="glass-card fade-up space-y-4 rounded-2xl p-6 sm:p-8"
        >
          <div className="space-y-2">
            <Label htmlFor="invoiceId" className="text-white/70">
              Invoice ID
            </Label>
            <div className="flex gap-2">
              <Input
                id="invoiceId"
                inputMode="numeric"
                placeholder="e.g. 1"
                value={idInput}
                onChange={(e) => setIdInput(e.target.value)}
                className="h-12 border-white/10 bg-white/5 font-mono text-lg text-white placeholder:text-white/25 focus-visible:ring-cyan-400/40"
              />
              <Button
                type="submit"
                variant="outline"
                className="h-12 shrink-0 gap-2 rounded-xl border-white/15 bg-white/5 px-5 hover:bg-white/10"
              >
                <Search className="h-4 w-4" />
                Lookup
              </Button>
            </div>
          </div>

          {isSuccess && hash && (
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-100">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-medium">Payment confirmed</p>
                  <a
                    href={EXPLORER_TX(hash)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-200/80 hover:text-emerald-100"
                  >
                    View on Arcscan
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {invoice && invoice.status === "unpaid" && (
            <div className="space-y-3 border-t border-white/[0.06] pt-4">
              <p className="text-sm text-white/50">
                You will send{" "}
                <span className="font-mono font-medium text-cyan-300">
                  {formatUsdc(invoice.amount)} USDC
                </span>{" "}
                as native value.
              </p>
              {!isConnected ? (
                <WalletConnect fullWidth />
              ) : isWrongNetwork ? (
                <div className="space-y-2">
                  <p className="text-xs text-amber-200/90">
                    Switch to Arc Testnet to pay.
                  </p>
                  <WalletConnect fullWidth />
                </div>
              ) : (
                <Button
                  type="button"
                  onClick={onPay}
                  disabled={!canPay}
                  className="btn-arc h-12 w-full rounded-full text-base font-semibold"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isWriting
                        ? "Confirm in wallet…"
                        : isConfirming
                          ? "Confirming…"
                          : "Paying…"}
                    </>
                  ) : (
                    `Pay ${formatUsdc(invoice.amount)} USDC`
                  )}
                </Button>
              )}
            </div>
          )}

          {invoice && invoice.status === "paid" && (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/55">
              This invoice is already paid. No further action needed.
            </div>
          )}
        </form>

        <div className="fade-up-delay-1 min-h-[280px]">
          {(isLoading || isFetching) && lookupId !== undefined && (
            <div className="invoice-glass space-y-4 rounded-2xl p-6">
              <Skeleton className="h-4 w-24 bg-white/10" />
              <Skeleton className="h-12 w-48 bg-white/10" />
              <Skeleton className="h-20 w-full bg-white/10" />
            </div>
          )}

          {!isLoading && notFound && lookupId !== undefined && (
            <div className="glass-card rounded-2xl p-8 text-center">
              <p className="font-display text-lg text-white">Invoice not found</p>
              <p className="mt-2 text-sm text-white/45">
                No invoice with ID #{lookupId.toString()} on this contract.
              </p>
            </div>
          )}

          {!isLoading && !isFetching && invoice && (
            <InvoiceCard invoice={invoice} />
          )}

          {lookupId === undefined && !invoice && (
            <div className="glass-card flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl p-8 text-center">
              <Search className="h-8 w-8 text-white/20" />
              <p className="mt-4 text-sm text-white/40">
                Enter an invoice ID to load details
              </p>
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}

export default function PayInvoicePage() {
  return (
    <Suspense
      fallback={
        <PageShell>
          <Skeleton className="mb-10 h-20 w-full max-w-xl bg-white/10" />
          <Skeleton className="h-64 w-full bg-white/10" />
        </PageShell>
      }
    >
      <PayInvoiceContent />
    </Suspense>
  );
}
