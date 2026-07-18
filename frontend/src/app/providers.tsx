"use client";

import { useState, useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, type State } from "wagmi";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { wagmiConfig } from "@/lib/wagmi";

/** Network banner is browser-only (reads wallet chain). */
const NetworkGuard = dynamic(
  () =>
    import("@/components/wallet/NetworkGuard").then((m) => m.NetworkGuard),
  { ssr: false },
);

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5_000,
        refetchOnWindowFocus: true,
        retry: 1,
      },
    },
  });
}

/**
 * Application wallet + data providers.
 * Hydration-safe: children always render; wallet chrome mounts after client.
 */
export function WalletProvider({
  children,
  initialState,
}: {
  children: ReactNode;
  /** Optional cookie-hydrated wagmi state (advanced SSR). */
  initialState?: State;
}) {
  // Stable QueryClient per browser session (not recreated each render)
  const [queryClient] = useState(makeQueryClient);

  // Defer reconnect until after hydration so UI is not connected on first paint
  const [reconnectOnMount, setReconnectOnMount] = useState(false);
  useEffect(() => {
    setReconnectOnMount(true);
  }, []);

  return (
    <WagmiProvider
      config={wagmiConfig}
      reconnectOnMount={reconnectOnMount}
      initialState={initialState}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={200}>
          {/* Client-only: returns null on server via dynamic ssr:false */}
          <NetworkGuard />
          {children}
          <Toaster
            theme="dark"
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
              classNames: {
                toast:
                  "glass-card border-white/10 bg-[var(--arc-navy)]/95 text-foreground backdrop-blur-xl",
              },
            }}
          />
        </TooltipProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

/** Alias used by the root layout. */
export function Providers({ children }: { children: ReactNode }) {
  return <WalletProvider>{children}</WalletProvider>;
}
