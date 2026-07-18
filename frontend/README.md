# InvoiceArc Frontend

Premium Next.js 14 (App Router) UI for **InvoiceArc** — on-chain invoices settled in native USDC on Arc Network.

## Stack

- **Next.js 14** + TypeScript
- **Tailwind CSS** + **shadcn/ui**
- **wagmi** + **viem** (wallet + contract)
- **TanStack Query**
- **lucide-react**
- Dark theme · Arc navy (`#0A2540`) · cyan accents

## Structure

```
frontend/
├── src/
│   ├── app/                 # App Router pages
│   ├── components/          # UI + wallet + invoice components
│   ├── hooks/               # wagmi / contract hooks
│   └── lib/                 # REQUIRED for @/lib/* path alias
│       ├── utils.ts         # cn()
│       ├── format.ts        # USDC helpers, errors
│       ├── wagmi.ts         # wagmi config
│       └── contracts/       # ABI + chain config
├── package.json
├── tsconfig.json            # baseUrl + paths: @/* → ./src/*
├── next.config.mjs
├── tailwind.config.ts
└── vercel.json
```

Path alias (must stay in sync with imports):

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  }
}
```

`@/lib/format` → `src/lib/format.ts`  
`@/lib/contracts/config` → `src/lib/contracts/config.ts`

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

## Vercel deployment

**Critical:** set the Vercel project **Root Directory** to `frontend`.

| Setting | Value |
| --- | --- |
| Framework Preset | Next.js |
| Root Directory | `frontend` |
| Build Command | `npm run build` (default) |
| Install Command | `npm ci` or `npm install` (default) |
| Output | default (do not override for Next.js) |

Env vars (Production + Preview):

- `NEXT_PUBLIC_INVOICE_ARC_ADDRESS`
- `NEXT_PUBLIC_ARC_RPC_URL`
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` (optional)

If the monorepo Root Directory is left as `.` (repo root), the root `vercel.json` installs and builds via `npm --prefix frontend`. Prefer Root Directory = `frontend` for the standard Next.js pipeline.

### Never gitignore `frontend/src/lib`

The Foundry repo uses `/lib/` (anchored) for dependencies. An unanchored `lib/` rule also matches `frontend/src/lib/` and causes Vercel to fail with:

```text
Module not found: Can't resolve '@/lib/format'
Module not found: Can't resolve '@/lib/contracts/config'
```

## Wallet (wagmi v2 + shadcn)

| Piece | Path |
| --- | --- |
| Provider | `src/app/providers.tsx` (`WalletProvider`) |
| Connect UI | `src/components/WalletButton.tsx` |
| Hook | `src/hooks/use-wallet.ts` |
| Contract | `src/hooks/use-invoice-arc.ts` |
| Network guard | `src/components/wallet/NetworkGuard.tsx` |
| Config | `src/lib/wagmi.ts` + `src/lib/contracts/config.ts` |

```ts
import { useCreateInvoice, usePayInvoice, useGetInvoice } from "@/hooks/use-invoice-arc";
```

## Scripts

```bash
npm run dev        # development
npm run build      # production build (must succeed on Vercel)
npm run start      # serve production
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

## Design notes

- Glassmorphism invoice cards with cyan edge glow
- Space Grotesk (display) + Inter (UI) + JetBrains Mono (addresses)
- Exact-amount payments via `msg.value` (no ERC-20 approve)
- Hydration-safe wallet UI (`dynamic` + `ssr: false`)
