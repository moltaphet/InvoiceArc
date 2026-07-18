import type { Metadata } from "next";
import { Inter, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/app/providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ContractBanner } from "@/components/contract-banner";
import { cn } from "@/lib/utils";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "InvoiceArc — Send Invoices. Get Paid on Arc.",
    template: "%s · InvoiceArc",
  },
  description:
    "On-chain invoices settled in native USDC on Arc Network. Create, share, and get paid with exact-amount payments.",
  keywords: [
    "Arc Network",
    "USDC",
    "invoice",
    "Web3",
    "stablecoin",
    "payments",
  ],
  openGraph: {
    title: "InvoiceArc",
    description: "Send invoices. Get paid in native USDC on Arc.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("dark", inter.variable, display.variable, mono.variable)}
      suppressHydrationWarning
    >
      <body
        className="flex min-h-screen flex-col font-sans antialiased"
        suppressHydrationWarning
      >
        <Providers>
          <ContractBanner />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
