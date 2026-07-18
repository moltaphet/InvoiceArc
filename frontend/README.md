# InvoiceArc Frontend

Premium Next.js 14 (App Router) UI for **InvoiceArc** — on-chain invoices settled in native USDC on Arc Network.

## Stack

- **Next.js 14** + TypeScript
- **Tailwind CSS** + **shadcn/ui**
- **wagmi** + **viem** (wallet + contract)
- **TanStack Query**
- **lucide-react**
- Dark theme · Arc navy (`#0A2540`) · cyan accents

## Deployed contract (Arc Testnet)

| | |
| --- | --- |
| **Address** | [`0xEEF01ECFcE2aA1cCF50B37Df4C1944894d12a509`](https://testnet.arcscan.app/address/0xEEF01ECFcE2aA1cCF50B37Df4C1944894d12a509) |
| **Chain ID** | `5042002` |
| **Native token** | USDC |

## Pages

| Route | Description |
| --- | --- |
| `/` | Landing — hero, features, CTAs |
| `/create` | Create invoice form + live preview |
| `/pay` | Lookup by ID + pay with native USDC |
| `/my-invoices` | List invoices for connected wallet |

## Setup

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

```env
NEXT_PUBLIC_INVOICE_ARC_ADDRESS=0xEEF01ECFcE2aA1cCF50B37Df4C1944894d12a509
NEXT_PUBLIC_ARC_RPC_URL=https://rpc.testnet.arc.network
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=   # optional
```

## Wallet (wagmi v2 + shadcn)

Pure **wagmi + viem** stack. Custom shadcn connect dialog.

| Piece | Path |
| --- | --- |
| Provider | `src/app/providers.tsx` (`WalletProvider`) |
| Connect UI | `src/components/WalletButton.tsx` |
| Hook | `src/hooks/use-wallet.ts` |
| Contract | `src/hooks/use-invoice-arc.ts` |
| Network guard | `src/components/wallet/NetworkGuard.tsx` |
| Config | `src/lib/wagmi.ts` + `src/lib/contracts/config.ts` |

- **Chain**: Arc Testnet (`5042002`), native **USDC**
- **Persistence**: cookie storage key `invoicearc.wallet`
- **Wrong network**: banner + confirm dialog before switch
- **UI**: truncated address, copy, USDC balance, disconnect

```ts
import { useCreateInvoice, usePayInvoice, useGetInvoice } from "@/hooks/use-invoice-arc";
```

## Scripts

```bash
npm run dev      # development
npm run build    # production build
npm run start    # serve production
npm run lint     # ESLint
```

## Design notes

- Glassmorphism invoice cards with cyan edge glow
- Space Grotesk (display) + Inter (UI) + JetBrains Mono (addresses)
- Exact-amount payments via `msg.value` (no ERC-20 approve)
- Hydration-safe wallet UI (`dynamic` + `ssr: false`)
