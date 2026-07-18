import Link from "next/link";
import { ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="relative mt-auto border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-sm font-semibold text-white/90">
            InvoiceArc
          </p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-white/40">
            On-chain invoices settled in native USDC on Arc Network. Built for
            builders who ship dollar-native money flows.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-white/45">
          <Link
            href="https://docs.arc.network"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition hover:text-cyan-300"
          >
            Arc Docs <ExternalLink className="h-3 w-3" />
          </Link>
          <Link
            href="https://testnet.arcscan.app"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition hover:text-cyan-300"
          >
            Arcscan <ExternalLink className="h-3 w-3" />
          </Link>
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[10px] tracking-wide text-cyan-300/70">
            Chain ID 5042002
          </span>
        </div>
      </div>
    </footer>
  );
}
