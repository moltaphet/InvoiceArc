"use client";

import {
  Copy,
  Check,
  ExternalLink,
  Link2,
  User,
  Wallet,
  FileText,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/invoice/status-badge";
import { Button } from "@/components/ui/button";
import {
  absolutePayUrl,
  formatTimestamp,
  formatUsdc,
  shortenAddress,
  type InvoiceView,
} from "@/lib/format";
import { EXPLORER_ADDRESS } from "@/lib/contracts/config";
import { cn } from "@/lib/utils";

interface InvoiceCardProps {
  invoice?: Partial<InvoiceView> & {
    amountLabel?: string;
    description?: string;
    recipient?: string;
  };
  /** Live preview mode (form values, may be incomplete) */
  preview?: boolean;
  className?: string;
  showActions?: boolean;
}

export function InvoiceCard({
  invoice,
  preview = false,
  className,
  showActions = true,
}: InvoiceCardProps) {
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const id = invoice?.id;
  const amount =
    invoice?.amountLabel ??
    (invoice?.amount !== undefined ? formatUsdc(invoice.amount) : "0.00");
  const description = invoice?.description?.trim() || "—";
  const recipient = invoice?.recipient
    ? shortenAddress(invoice.recipient, 5)
    : "0x…";
  const creator = invoice?.creator
    ? shortenAddress(invoice.creator, 5)
    : preview
      ? "You"
      : "—";
  const status = invoice?.status ?? "unpaid";

  const copyId = async () => {
    if (id === undefined) return;
    await navigator.clipboard.writeText(id.toString());
    setCopiedId(true);
    toast.success("Invoice ID copied");
    setTimeout(() => setCopiedId(false), 1500);
  };

  const copyLink = async () => {
    if (id === undefined) return;
    await navigator.clipboard.writeText(absolutePayUrl(id));
    setCopiedLink(true);
    toast.success("Payment link copied");
    setTimeout(() => setCopiedLink(false), 1500);
  };

  return (
    <article
      className={cn(
        "invoice-glass group relative overflow-hidden rounded-2xl p-6 transition duration-300",
        "hover:shadow-[0_0_40px_-10px_rgba(34,211,238,0.35)]",
        className,
      )}
    >
      {/* Decorative edge glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-cyan-500/10 blur-3xl transition group-hover:bg-cyan-400/15" />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-cyan-400/70">
            {preview ? "Preview" : "Invoice"}
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold tracking-tight text-white">
            {id !== undefined ? (
              <span className="font-mono">#{id.toString()}</span>
            ) : (
              <span className="text-white/40">New invoice</span>
            )}
          </h3>
        </div>
        {!preview && invoice?.status && <StatusBadge status={status} />}
        {preview && (
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/50">
            Draft
          </span>
        )}
      </div>

      <div className="relative mt-6">
        <p className="text-xs text-white/45">Amount due</p>
        <p className="mt-1 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          <span className="bg-gradient-to-br from-white via-cyan-100 to-cyan-300 bg-clip-text text-transparent">
            {amount}
          </span>
          <span className="ml-2 text-lg font-medium text-cyan-300/80 sm:text-xl">
            USDC
          </span>
        </p>
      </div>

      <div className="relative mt-6 space-y-3 border-t border-white/[0.06] pt-5">
        <Row
          icon={<FileText className="h-3.5 w-3.5" />}
          label="Description"
          value={description}
        />
        <Row
          icon={<Wallet className="h-3.5 w-3.5" />}
          label="Recipient"
          value={
            invoice?.recipient ? (
              <a
                href={EXPLORER_ADDRESS(invoice.recipient)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-cyan-200/90 hover:text-cyan-100"
              >
                {recipient}
                <ExternalLink className="h-3 w-3 opacity-50" />
              </a>
            ) : (
              <span className="font-mono">{recipient}</span>
            )
          }
        />
        <Row
          icon={<User className="h-3.5 w-3.5" />}
          label="Creator"
          value={<span className="font-mono">{creator}</span>}
        />
        {invoice?.createdAt ? (
          <Row
            label="Created"
            value={formatTimestamp(invoice.createdAt)}
          />
        ) : null}
        {status === "paid" && invoice?.paidAt ? (
          <Row label="Paid at" value={formatTimestamp(invoice.paidAt)} />
        ) : null}
      </div>

      {showActions && !preview && id !== undefined && (
        <div className="relative mt-6 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={copyId}
            className="gap-1.5 rounded-full border-white/10 bg-white/5 text-xs hover:bg-white/10"
          >
            {copiedId ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            Copy ID
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={copyLink}
            className="gap-1.5 rounded-full border-white/10 bg-white/5 text-xs hover:bg-white/10"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Link2 className="h-3.5 w-3.5" />
            )}
            Copy pay link
          </Button>
        </div>
      )}
    </article>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="flex shrink-0 items-center gap-1.5 text-white/40">
        {icon}
        {label}
      </span>
      <span className="max-w-[60%] text-right text-white/85 break-words">
        {value}
      </span>
    </div>
  );
}
