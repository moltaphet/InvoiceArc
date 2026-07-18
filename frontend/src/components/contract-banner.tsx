"use client";

import { ExternalLink, FileCode2 } from "lucide-react";
import {
  INVOICE_ARC_ADDRESS,
  EXPLORER_CONTRACT,
  isContractConfigured,
} from "@/lib/contracts/config";
import { shortenAddress } from "@/lib/format";

export function ContractBanner() {
  if (!isContractConfigured) {
    return (
      <div className="border-b border-amber-400/20 bg-amber-400/10 px-4 py-2.5 text-center text-xs text-amber-100/90 sm:text-sm">
        Contract address not set. Add{" "}
        <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[11px]">
          NEXT_PUBLIC_INVOICE_ARC_ADDRESS
        </code>{" "}
        to <code className="font-mono text-[11px]">.env.local</code>.
      </div>
    );
  }

  return (
    <div className="border-b border-cyan-400/15 bg-cyan-400/[0.06] px-4 py-2 text-center text-[11px] text-cyan-100/80 sm:text-xs">
      <span className="inline-flex flex-wrap items-center justify-center gap-2">
        <FileCode2 className="h-3.5 w-3.5 text-cyan-300" />
        <span>
          Live on Arc Testnet ·{" "}
          <span className="font-mono text-cyan-200">
            {shortenAddress(INVOICE_ARC_ADDRESS, 6)}
          </span>
        </span>
        <a
          href={EXPLORER_CONTRACT}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-cyan-300 transition hover:text-cyan-100"
        >
          Arcscan
          <ExternalLink className="h-3 w-3" />
        </a>
      </span>
    </div>
  );
}
