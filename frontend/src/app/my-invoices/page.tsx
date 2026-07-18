"use client";

import Link from "next/link";
import { FileText, Plus, RefreshCw } from "lucide-react";
import { PageHeader, PageShell } from "@/components/layout/page-shell";
import { InvoiceCard } from "@/components/invoice/invoice-card";
import { StatusBadge } from "@/components/invoice/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WalletConnect } from "@/components/WalletConnect";
import { useMyInvoices } from "@/hooks/use-invoice-arc";
import { formatUsdc, payInvoicePath, shortenAddress } from "@/lib/format";
import {
  isContractConfigured,
  INVOICE_ARC_ADDRESS,
  EXPLORER_CONTRACT,
} from "@/lib/contracts/config";

export default function MyInvoicesPage() {
  const { invoices, isConnected, isLoading, isFetching, refetch } =
    useMyInvoices();

  return (
    <PageShell>
      <PageHeader
        eyebrow="Portfolio"
        title="My invoices"
        description="Invoices created by your connected wallet. Copy IDs or payment links to share with payers."
        action={
          <div className="flex flex-wrap gap-2">
            {isConnected && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                className="gap-1.5 rounded-full border-white/15 bg-white/5"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            )}
            <Button asChild size="sm" className="btn-arc gap-1.5 rounded-full">
              <Link href="/create">
                <Plus className="h-3.5 w-3.5" />
                New invoice
              </Link>
            </Button>
          </div>
        }
      />

      {!isConnected && (
        <div className="glass-card fade-up mx-auto max-w-md rounded-2xl p-10 text-center">
          <FileText className="mx-auto h-10 w-10 text-white/25" />
          <h2 className="mt-4 font-display text-xl font-semibold text-white">
            Connect to view invoices
          </h2>
          <p className="mt-2 text-sm text-white/45">
            Your created invoices are loaded from the InvoiceArc contract for
            the connected address.
          </p>
          <div className="mt-6 flex justify-center">
            <WalletConnect />
          </div>
        </div>
      )}

      {isConnected && !isContractConfigured && (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-amber-100/80">
          Contract address is not configured.
        </div>
      )}

      {isConnected && isContractConfigured && isLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="invoice-glass space-y-4 rounded-2xl p-6">
              <Skeleton className="h-4 w-20 bg-white/10" />
              <Skeleton className="h-10 w-40 bg-white/10" />
              <Skeleton className="h-16 w-full bg-white/10" />
            </div>
          ))}
        </div>
      )}

      {isConnected && isContractConfigured && !isLoading && invoices.length === 0 && (
        <div className="glass-card fade-up rounded-2xl p-12 text-center">
          <FileText className="mx-auto h-10 w-10 text-white/20" />
          <h2 className="mt-4 font-display text-xl font-semibold text-white">
            No invoices yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-white/45">
            Create your first on-chain invoice and it will show up here.
          </p>
          <p className="mt-3 text-[11px] text-white/30">
            Reading from{" "}
            <a
              href={EXPLORER_CONTRACT}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-cyan-400/70 hover:text-cyan-300"
            >
              {shortenAddress(INVOICE_ARC_ADDRESS, 4)}
            </a>
          </p>
          <Button asChild className="btn-arc mt-6 rounded-full">
            <Link href="/create">
              <Plus className="mr-1.5 h-4 w-4" />
              Create invoice
            </Link>
          </Button>
        </div>
      )}

      {isConnected && invoices.length > 0 && (
        <>
          {/* Desktop-friendly summary table strip */}
          <div className="mb-6 hidden overflow-hidden rounded-2xl border border-white/10 md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-white/40">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Recipient</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {[...invoices].reverse().map((inv) => (
                  <tr
                    key={inv.id.toString()}
                    className="bg-white/[0.01] transition hover:bg-white/[0.04]"
                  >
                    <td className="px-4 py-3 font-mono text-cyan-200">
                      #{inv.id.toString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-white">
                      {formatUsdc(inv.amount)} USDC
                    </td>
                    <td className="px-4 py-3 font-mono text-white/60">
                      {shortenAddress(inv.recipient)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-white/50">
                      {inv.description}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        asChild
                        size="sm"
                        variant="ghost"
                        className="rounded-full text-cyan-300 hover:bg-cyan-400/10 hover:text-cyan-200"
                      >
                        <Link href={payInvoicePath(inv.id)}>Open</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[...invoices].reverse().map((inv) => (
              <div key={inv.id.toString()} className="fade-up">
                <InvoiceCard invoice={inv} />
              </div>
            ))}
          </div>
        </>
      )}
    </PageShell>
  );
}
