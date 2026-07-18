import {
  createConfig,
  createStorage,
  http,
  cookieStorage,
  type CreateConnectorFn,
} from "wagmi";
import { injected, coinbaseWallet, walletConnect } from "wagmi/connectors";
import { ARC_RPC_URL, arcTestnet } from "@/lib/contracts/config";

const WC_PROJECT_ID = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID?.trim();

const appMetadata = {
  name: "InvoiceArc",
  description: "On-chain invoices settled in native USDC on Arc Network",
  url: "https://invoicearc.app",
  icons: ["https://testnet.arcscan.app/favicon.ico"] as string[],
};

/**
 * SSR-safe storage.
 * Always use cookieStorage at config creation time so server and client share
 * the same storage adapter shape. Client also writes to localStorage via a
 * thin wrapper after mount if needed — but cookieStorage alone is enough for
 * reconnect and avoids `typeof window` branching during module init.
 */
const storage = createStorage({
  key: "invoicearc.wallet",
  storage: cookieStorage,
});

/**
 * Wagmi v2 config — Arc Testnet only (custom chain, native USDC).
 * Injected (MetaMask/Rabby) is primary; Coinbase + WalletConnect optional.
 */
const connectors: CreateConnectorFn[] = [
  injected({
    shimDisconnect: true,
    unstable_shimAsyncInject: 2_500,
  }),
  coinbaseWallet({
    appName: appMetadata.name,
    appLogoUrl: appMetadata.icons[0],
    preference: "all",
  }),
];

if (WC_PROJECT_ID && WC_PROJECT_ID.length >= 32) {
  connectors.push(
    walletConnect({
      projectId: WC_PROJECT_ID,
      metadata: { ...appMetadata },
      showQrModal: true,
    }) as CreateConnectorFn,
  );
}

export const wagmiConfig = createConfig({
  chains: [arcTestnet],
  connectors,
  storage,
  ssr: true,
  multiInjectedProviderDiscovery: true,
  transports: {
    [arcTestnet.id]: http(ARC_RPC_URL, {
      batch: true,
      retryCount: 3,
      timeout: 25_000,
    }),
  },
});

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
