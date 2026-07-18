import { defineChain, type Address, isAddress } from "viem";
import { invoiceArcAbi } from "./abi";

/** Official Arc Testnet RPC (native USDC gas token). */
export const ARC_RPC_URL =
  process.env.NEXT_PUBLIC_ARC_RPC_URL || "https://rpc.testnet.arc.network";

export const ARC_EXPLORER_URL = "https://testnet.arcscan.app";

/**
 * Arc Network public testnet — not in default wagmi/viem chain lists.
 * Native currency is USDC (18 decimals), not ETH.
 */
export const arcTestnet = defineChain({
  id: 5042002,
  name: "Arc Testnet",
  nativeCurrency: {
    name: "USD Coin",
    symbol: "USDC",
    decimals: 18,
  },
  rpcUrls: {
    default: { http: [ARC_RPC_URL] },
    public: { http: [ARC_RPC_URL] },
  },
  blockExplorers: {
    default: {
      name: "Arcscan",
      url: ARC_EXPLORER_URL,
    },
  },
  testnet: true,
});

export const ARC_CHAIN_ID = arcTestnet.id;

/** Deployed InvoiceArc on Arc Testnet (Builder deploy). */
export const DEPLOYED_INVOICE_ARC =
  "0xEEF01ECFcE2aA1cCF50B37Df4C1944894d12a509" as const;

const envAddress = process.env.NEXT_PUBLIC_INVOICE_ARC_ADDRESS?.trim();

/**
 * Contract address: env override, else known testnet deploy.
 */
export const INVOICE_ARC_ADDRESS = (
  envAddress && isAddress(envAddress) ? envAddress : DEPLOYED_INVOICE_ARC
) as Address;

export const isContractConfigured =
  INVOICE_ARC_ADDRESS !== "0x0000000000000000000000000000000000000000" &&
  isAddress(INVOICE_ARC_ADDRESS);

export const contractConfig = {
  address: INVOICE_ARC_ADDRESS,
  abi: invoiceArcAbi,
  chainId: ARC_CHAIN_ID,
} as const;

export const EXPLORER_TX = (hash: string) =>
  `${arcTestnet.blockExplorers.default.url}/tx/${hash}`;

export const EXPLORER_ADDRESS = (address: string) =>
  `${arcTestnet.blockExplorers.default.url}/address/${address}`;

export const EXPLORER_CONTRACT = EXPLORER_ADDRESS(INVOICE_ARC_ADDRESS);
