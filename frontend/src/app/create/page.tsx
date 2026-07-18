"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, CheckCircle2, ExternalLink, ArrowRight } from "lucide-react";
import { useAccount } from "wagmi";
import { toast } from "sonner";
import { PageHeader, PageShell } from "@/components/layout/page-shell";
import { InvoiceCard } from "@/components/invoice/invoice-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateInvoice } from "@/hooks/use-invoice-arc";
import {
  EXPLORER_TX,
  EXPLORER_CONTRACT,
  isContractConfigured,
  INVOICE_ARC_ADDRESS,
} from "@/lib/contracts/config";
import { friendlyError, payInvoicePath, shortenAddress } from "@/lib/format";
import { WalletConnect } from "@/components/WalletConnect";
import { useWallet } from "@/hooks/use-wallet";

export default function CreateInvoicePage() {
  const { isConnected } = useAccount();
  const { isWrongNetwork, isArcNetwork } = useWallet();
  const {
    createInvoice,
    isPending,
    isWriting,
    isConfirming,
    isSuccess,
    hash,
    invoiceId,
    reset,
  } = useCreateInvoice();

  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const canSubmit = useMemo(() => {
    return (
      isConnected &&
      isArcNetwork &&
      isContractConfigured &&
      recipient.trim().length > 0 &&
      amount.trim().length > 0 &&
      description.trim().length > 0 &&
      !isPending
    );
  }, [
    isConnected,
    isArcNetwork,
    recipient,
    amount,
    description,
    isPending,
  ]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createInvoice({ recipient, amount, description });
      toast.success("Confirm the transaction in your wallet…");
    } catch (err) {
      toast.error(friendlyError(err));
    }
  };

  const onReset = () => {
    reset();
    setRecipient("");
    setAmount("");
    setDescription("");
  };

  if (isSuccess && hash) {
    return (
      <PageShell narrow>
        <div className="fade-up glass-card mx-auto max-w-lg rounded-3xl p-8 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold text-white">
            Invoice created
          </h1>
          <p className="mt-2 text-sm text-white/50">
            Your invoice is live on Arc. Share the ID or payment link with your
            payer.
          </p>
          {invoiceId !== undefined && (
            <p className="mt-6 font-display text-4xl font-semibold text-cyan-300">
              #{invoiceId.toString()}
            </p>
          )}
          <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {invoiceId !== undefined && (
              <Button asChild className="btn-arc rounded-full">
                <Link href={payInvoicePath(invoiceId)}>
                  Open payment page
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            )}
            <Button
              asChild
              variant="outline"
              className="rounded-full border-white/15 bg-white/5"
            >
              <a href={EXPLORER_TX(hash)} target="_blank" rel="noopener noreferrer">
                View tx
                <ExternalLink className="ml-2 h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
          <Button
            variant="ghost"
            className="mt-4 text-white/50 hover:text-white"
            onClick={onReset}
          >
            Create another
          </Button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Create"
        title="New invoice"
        description="Set the recipient, amount in native USDC, and a short description. Anyone can pay once the invoice is on-chain."
      />

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
        <form
          onSubmit={onSubmit}
          className="glass-card fade-up space-y-5 rounded-2xl p-6 sm:p-8"
        >
          <div className="space-y-2">
            <Label htmlFor="amount" className="text-white/70">
              Amount (USDC)
            </Label>
            <div className="relative">
              <Input
                id="amount"
                inputMode="decimal"
                placeholder="100.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-12 border-white/10 bg-white/5 pr-16 font-mono text-lg text-white placeholder:text-white/25 focus-visible:ring-cyan-400/40"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-cyan-300/70">
                USDC
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="recipient" className="text-white/70">
              Recipient address
            </Label>
            <Input
              id="recipient"
              placeholder="0x…"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              spellCheck={false}
              className="h-12 border-white/10 bg-white/5 font-mono text-sm text-white placeholder:text-white/25 focus-visible:ring-cyan-400/40"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-white/70">
              Description
            </Label>
            <Textarea
              id="description"
              placeholder="Consulting services — March 2026"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="resize-none border-white/10 bg-white/5 text-white placeholder:text-white/25 focus-visible:ring-cyan-400/40"
            />
          </div>

          {!isConnected ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm text-white/55">
                Connect a wallet on Arc Testnet to create an invoice.
              </p>
              <WalletConnect />
            </div>
          ) : isWrongNetwork ? (
            <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-4 text-sm text-amber-100">
              Switch to Arc Testnet (chain 5042002) to create invoices.
              <div className="mt-3">
                <WalletConnect />
              </div>
            </div>
          ) : (
            <Button
              type="submit"
              disabled={!canSubmit}
              className="btn-arc h-12 w-full rounded-full text-base font-semibold"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isWriting
                    ? "Confirm in wallet…"
                    : isConfirming
                      ? "Confirming on Arc…"
                      : "Processing…"}
                </>
              ) : (
                "Generate Invoice"
              )}
            </Button>
          )}

          <p className="text-center text-[11px] text-white/30">
            Contract{" "}
            <a
              href={EXPLORER_CONTRACT}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-cyan-400/70 hover:text-cyan-300"
            >
              {shortenAddress(INVOICE_ARC_ADDRESS, 4)}
            </a>
            {" · "}
            amounts in native USDC
          </p>
        </form>

        <div className="fade-up-delay-1 lg:sticky lg:top-24">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-white/35">
            Live preview
          </p>
          <InvoiceCard
            preview
            showActions={false}
            invoice={{
              amountLabel: amount.trim() || "0.00",
              description: description || "Your description appears here",
              recipient: (recipient ||
                "0x0000000000000000000000000000000000000000") as `0x${string}`,
            }}
          />
        </div>
      </div>
    </PageShell>
  );
}
