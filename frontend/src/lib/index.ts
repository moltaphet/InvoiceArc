/**
 * Barrel export for @/lib/*
 * Keeps path-alias modules discoverable and importable as a group.
 */
export { cn } from "./utils";
export {
  type InvoiceStatus,
  type InvoiceView,
  mapInvoice,
  formatUsdc,
  parseUsdc,
  shortenAddress,
  formatTimestamp,
  payInvoicePath,
  absolutePayUrl,
  friendlyError,
} from "./format";
export { wagmiConfig } from "./wagmi";
export {
  ARC_RPC_URL,
  ARC_EXPLORER_URL,
  arcTestnet,
  ARC_CHAIN_ID,
  DEPLOYED_INVOICE_ARC,
  INVOICE_ARC_ADDRESS,
  isContractConfigured,
  contractConfig,
  EXPLORER_TX,
  EXPLORER_ADDRESS,
  EXPLORER_CONTRACT,
} from "./contracts/config";
export { invoiceArcAbi, type InvoiceArcAbi } from "./contracts/abi";
