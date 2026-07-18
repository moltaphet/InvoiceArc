import Link from "next/link";
import {
  ArrowRight,
  Shield,
  Zap,
  Coins,
  FileCheck2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { InvoiceCard } from "@/components/invoice/invoice-card";

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      {/* Ambient grid + orbs */}
      <div className="pointer-events-none absolute inset-0 arc-grid opacity-60" />
      <div className="pointer-events-none absolute left-1/2 top-24 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-500/15 blur-[100px]" />
      <div className="pointer-events-none absolute right-0 top-40 h-64 w-64 rounded-full bg-blue-600/20 blur-[90px]" />

      <section className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-16 sm:px-6 sm:pb-28 sm:pt-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16">
        <div>
          <div className="fade-up inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-cyan-200">
            <Sparkles className="h-3 w-3" />
            Arc Network · Native USDC
          </div>

          <h1 className="fade-up-delay-1 mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Send Invoices.
            <br />
            <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-blue-400 bg-clip-text text-transparent">
              Get Paid on Arc.
            </span>
          </h1>

          <p className="fade-up-delay-2 mt-6 max-w-xl text-base leading-relaxed text-white/55 sm:text-lg">
            Issue on-chain invoices and settle them in{" "}
            <span className="text-cyan-200/90">native USDC</span> — the gas token
            on Arc. Exact amounts, transparent status, no ERC-20 approve dance.
          </p>

          <div className="fade-up-delay-3 mt-8 flex flex-wrap items-center gap-3">
            <Button
              asChild
              size="lg"
              className="btn-arc h-12 rounded-full px-7 text-base font-semibold shadow-glow"
            >
              <Link href="/create">
                Create Invoice
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-full border-white/15 bg-white/5 px-7 text-base text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="/pay">Pay an Invoice</Link>
            </Button>
          </div>

          <dl className="fade-up-delay-3 mt-12 grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-8 sm:max-w-lg">
            {[
              { label: "Settlement", value: "Native USDC" },
              { label: "Network", value: "Arc Testnet" },
              { label: "Chain ID", value: "5042002" },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="text-[10px] uppercase tracking-wider text-white/35">
                  {stat.label}
                </dt>
                <dd className="mt-1 font-display text-sm font-medium text-white/90 sm:text-base">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="fade-up-delay-2 relative mx-auto w-full max-w-md lg:mx-0">
          <div className="float-slow">
            <InvoiceCard
              preview
              showActions={false}
              invoice={{
                amountLabel: "2,500.00",
                description: "Product design sprint — Q1",
                recipient: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0" as `0x${string}`,
                creator: "0x0000000000000000000000000000000000000000" as `0x${string}`,
                status: "unpaid",
              }}
            />
          </div>
          <div className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-b from-cyan-500/20 to-transparent blur-2xl" />
        </div>
      </section>

      {/* Features */}
      <section className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="mb-10 max-w-xl">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-400/80">
            Why InvoiceArc
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
            Dollar-native payments, on-chain clarity
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="glass-card group rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/25 hover:shadow-glow"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20 transition group-hover:bg-cyan-400/15">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-white">
                {f.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/45">
                {f.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[var(--arc-navy)] to-[var(--arc-deep)] p-8 sm:p-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="relative max-w-lg">
            <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">
              Ready to invoice on Arc?
            </h2>
            <p className="mt-3 text-sm text-white/50 sm:text-base">
              Connect a wallet on Arc Testnet, create an invoice, and share the
              payment link. Settled in native USDC.
            </p>
            <Button
              asChild
              className="btn-arc mt-6 rounded-full px-6 font-semibold"
            >
              <Link href="/create">
                Create your first invoice
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

const features = [
  {
    icon: Coins,
    title: "Native USDC",
    body: "Pay with Arc’s gas token. No token approvals — just exact msg.value settlement.",
  },
  {
    icon: FileCheck2,
    title: "Exact amounts",
    body: "Over or under payment reverts. Recipients always receive the full invoice amount.",
  },
  {
    icon: Shield,
    title: "On-chain truth",
    body: "Status, timestamps, and payees are public. One source of truth for every invoice.",
  },
  {
    icon: Zap,
    title: "Share & settle",
    body: "Copy a payment link or invoice ID. Anyone can pay — funds go straight to the recipient.",
  },
];
