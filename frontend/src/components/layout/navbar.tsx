"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, FileText, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { WalletButtonSkeleton } from "@/components/WalletButtonSkeleton";
import { cn } from "@/lib/utils";

/** Wallet UI never SSR — skeleton only until client bundle loads. */
const WalletButton = dynamic(
  () => import("@/components/WalletButton").then((m) => m.WalletButton),
  {
    ssr: false,
    loading: () => <WalletButtonSkeleton className="max-w-full" />,
  },
);

const links = [
  { href: "/create", label: "Create" },
  { href: "/pay", label: "Pay" },
  { href: "/my-invoices", label: "My Invoices" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="absolute inset-0 border-b border-white/[0.06] bg-[var(--arc-deep)]/70 backdrop-blur-xl" />
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-blue-600/30 ring-1 ring-cyan-400/30 transition group-hover:ring-cyan-300/50 group-hover:shadow-[0_0_20px_rgba(34,211,238,0.25)]">
            <FileText className="h-4 w-4 text-cyan-300" />
            <Sparkles className="absolute -right-1 -top-1 h-3 w-3 text-cyan-200 opacity-0 transition group-hover:opacity-100" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-display text-base font-semibold tracking-tight text-white">
              InvoiceArc
            </span>
            <span className="hidden text-[10px] uppercase tracking-[0.18em] text-cyan-400/70 sm:block">
              Native USDC
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-all duration-200",
                  active
                    ? "bg-white/10 text-white shadow-inner shadow-cyan-500/10"
                    : "text-white/60 hover:bg-white/5 hover:text-white",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-0 max-w-[min(100%,14rem)] sm:max-w-none">
            <WalletButton className="max-w-full" />
          </div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-white hover:bg-white/10 md:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="border-white/10 bg-[var(--arc-navy)] text-white"
            >
              <SheetHeader>
                <SheetTitle className="font-display text-left text-white">
                  InvoiceArc
                </SheetTitle>
              </SheetHeader>
              <div className="mt-8 flex flex-col gap-2">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "rounded-xl px-4 py-3 text-base transition",
                      pathname === link.href
                        ? "bg-cyan-500/15 text-cyan-200"
                        : "text-white/70 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
