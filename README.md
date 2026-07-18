# InvoiceArc

**On-chain invoices. Paid in native USDC on Arc.**

InvoiceArc is a minimal, production-minded smart contract and Next.js app for creating and settling invoices on [Arc Network](https://www.arc.network) — Circle’s stablecoin-native L1 where **USDC is the gas token**. Anyone can issue an invoice; anyone can pay it with the exact native amount; funds go straight to the recipient.

Built as a clean Builder portfolio piece: custom errors, CEI, full events, gas-aware storage, Foundry tests, and a dark Arc-themed frontend.

---

## Why Arc?

| Property | Arc Testnet |
| --- | --- |
| **Native token** | USDC (gas + value transfer) |
| **Chain ID** | `5042002` |
| **RPC** | `https://rpc.testnet.arc.network` |
| **Explorer** | [testnet.arcscan.app](https://testnet.arcscan.app) |

Dollar-denominated fees and payments make invoicing a natural fit: amount on-chain is the amount the payer expects to send — no ETH/USDC dual-token UX.

---

## Features

- **Create invoices** — recipient, amount (native USDC), description
- **Unique sequential IDs** — starting at `1`
- **Pay with exact amount** — `msg.value` must match; over/under payment reverts
- **Direct settlement** — paid funds transfer to the recipient in the same tx
- **Creator views** — list IDs or full invoice records for a creator
- **Events** — `InvoiceCreated`, `InvoicePaid` for indexers and UIs
- **Custom errors** — no string `require`s
- **CEI** — status updated before external transfer

---

## Architecture

```
createInvoice(recipient, amount, description)
        │
        ▼
   Invoice { Unpaid }  ── payInvoice{value: amount}(id) ──►  Transfer → recipient
        │                                                              │
        └──────────────────── status = Paid ◄──────────────────────────┘
```

### Storage layout (gas-efficient)

| Slot / mapping | Purpose |
| --- | --- |
| `invoiceCount` | Total invoices / next ID − 1 |
| `_invoices[id]` | Full `Invoice` struct |
| `_creatorInvoiceIds[creator]` | Enumerable ID list per creator |

### Invoice lifecycle

```
Unpaid  ──payInvoice──►  Paid
  ▲                        │
  └──── no reverse path ───┘
```

---

## Project structure

```
InvoiceArc/
├── src/
│   └── InvoiceArc.sol      # Core contract
├── script/
│   └── Deploy.s.sol        # Foundry deploy script
├── test/
│   └── InvoiceArc.t.sol    # Unit + fuzz tests
├── frontend/               # Next.js 14 UI (wagmi + shadcn)
├── foundry.toml
├── .env.example
└── README.md
```

---

## Smart contract

### Write

```solidity
function createInvoice(address recipient, uint256 amount, string calldata description)
    external
    returns (uint256 invoiceId);

function payInvoice(uint256 invoiceId) external payable;
```

### Read

```solidity
function getInvoice(uint256 invoiceId) external view returns (Invoice memory);
function getInvoiceIdsByCreator(address creator) external view returns (uint256[] memory);
function getInvoicesByCreator(address creator) external view returns (Invoice[] memory);
function getCreatorInvoiceCount(address creator) external view returns (uint256);
function isPaid(uint256 invoiceId) external view returns (bool);
function invoiceCount() external view returns (uint256);
```

### Custom errors

| Error | When |
| --- | --- |
| `InvalidRecipient` | `recipient == address(0)` |
| `InvalidAmount` | `amount == 0` |
| `EmptyDescription` | empty description |
| `InvoiceNotFound` | unknown ID |
| `InvoiceAlreadyPaid` | second payment attempt |
| `IncorrectPaymentAmount` | `msg.value != amount` |
| `TransferFailed` | recipient rejected native transfer |

---

## Getting started (Foundry)

### Prerequisites

- [Foundry](https://book.getfoundry.sh/getting-started/installation)
- A funded Arc Testnet wallet (native USDC)

### Install & test

```bash
forge install foundry-rs/forge-std --no-git --shallow
forge build
forge test -vvv
```

### Deploy to Arc Testnet

```bash
cp .env.example .env
# Set PRIVATE_KEY and ARC_TESTNET_RPC_URL
source .env

forge script script/Deploy.s.sol:Deploy \
  --rpc-url $ARC_TESTNET_RPC_URL \
  --broadcast \
  -vvvv
```

---

## Frontend (Next.js)

Premium dark UI with Arc navy / cyan accents, wallet connect, create / pay / my-invoices flows.

**Live contract (Arc Testnet):**  
[`0xEEF01ECFcE2aA1cCF50B37Df4C1944894d12a509`](https://testnet.arcscan.app/address/0xEEF01ECFcE2aA1cCF50B37Df4C1944894d12a509)

```bash
cd frontend
cp .env.example .env.local
# NEXT_PUBLIC_INVOICE_ARC_ADDRESS is pre-filled for the deploy above
npm install
npm run build   # must succeed (same command Vercel runs)
npm run dev
```

### Vercel

| Setting | Value |
| --- | --- |
| **Root Directory** | `frontend` |
| Framework | Next.js |
| Build | `npm run build` |

Do **not** gitignore `frontend/src/lib` — path aliases (`@/lib/*`) require those modules in the git clone Vercel builds from. The Foundry ignore is anchored as `/lib/` (repo root only).

See [`frontend/README.md`](./frontend/README.md) for full docs.

---

## Security notes

- **Exact amount only** — prevents partial or overpayment confusion; no refund path needed.
- **CEI** — `status` and `paidAt` are written before `recipient.call`.
- **No admin / upgrade** — immutable logic; no privileged roles.
- **Reentrancy** — state transition to `Paid` blocks double payment before the external call returns.
- **Recipient contracts** — if `recipient` reverts on receive, payment reverts with `TransferFailed` (invoice stays unpaid).

This project is educational / portfolio-grade. Audit before any production value.

---

## Design choices

| Choice | Rationale |
| --- | --- |
| Native USDC (`msg.value`) | Arc’s native gas token is USDC — no ERC-20 approve flow |
| Sequential IDs from 1 | Simple UX; `id == 0` means “not found” |
| Reject empty description | Avoids useless on-chain noise |
| Creator ID array | O(1) create; cheap “my invoices” for builders |
| No invoice cancellation | Keeps surface small; unpaid invoices are harmless |

---

## License

MIT

---

## Links

- [Arc Network](https://www.arc.network)
- [Connect to Arc](https://docs.arc.network)
- [Arc Testnet Explorer](https://testnet.arcscan.app)
- [Foundry Book](https://book.getfoundry.sh)

*Built for the Arc Builder journey — invoices that settle in dollars, on-chain.*
