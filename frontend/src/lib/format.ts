import { formatUnits, parseUnits, type Address } from "viem";

export type InvoiceStatus = "unpaid" | "paid";

export interface InvoiceView {
  id: bigint;
  creator: Address;
  recipient: Address;
  amount: bigint;
  description: string;
  status: InvoiceStatus;
  createdAt: number;
  paidAt: number;
}

/** Map on-chain tuple / struct to a UI-friendly invoice. */
export function mapInvoice(raw: {
  id: bigint;
  creator: Address;
  recipient: Address;
  amount: bigint;
  description: string;
  status: number | bigint;
  createdAt: number | bigint;
  paidAt: number | bigint;
}): InvoiceView {
  const statusNum = Number(raw.status);
  return {
    id: raw.id,
    creator: raw.creator,
    recipient: raw.recipient,
    amount: raw.amount,
    description: raw.description,
    status: statusNum === 1 ? "paid" : "unpaid",
    createdAt: Number(raw.createdAt),
    paidAt: Number(raw.paidAt),
  };
}

/** Format native USDC (18 decimals) for display. */
export function formatUsdc(amount: bigint, fractionDigits = 2): string {
  const value = Number(formatUnits(amount, 18));
  return value.toLocaleString(undefined, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

/** Parse a human USDC amount string into wei (18 decimals). */
export function parseUsdc(value: string): bigint {
  const cleaned = value.trim().replace(/,/g, "");
  if (!cleaned || Number.isNaN(Number(cleaned))) {
    throw new Error("Invalid amount");
  }
  return parseUnits(cleaned, 18);
}

export function shortenAddress(address: string, chars = 4): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 2 + chars)}…${address.slice(-chars)}`;
}

export function formatTimestamp(unix: number): string {
  if (!unix) return "—";
  return new Date(unix * 1000).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function payInvoicePath(id: string | number | bigint): string {
  return `/pay?id=${id.toString()}`;
}

export function absolutePayUrl(id: string | number | bigint): string {
  if (typeof window === "undefined") return payInvoicePath(id);
  return `${window.location.origin}${payInvoicePath(id)}`;
}

/** Human-readable contract custom errors and wallet rejections. */
export function friendlyError(err: unknown): string {
  const message =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : "Transaction failed";

  const map: Record<string, string> = {
    InvalidRecipient: "Recipient address is invalid.",
    InvalidAmount: "Amount must be greater than zero.",
    EmptyDescription: "Description cannot be empty.",
    InvoiceNotFound: "Invoice not found.",
    InvoiceAlreadyPaid: "This invoice is already paid.",
    IncorrectPaymentAmount: "Send the exact invoice amount in USDC.",
    TransferFailed: "Native transfer to recipient failed.",
    "User rejected": "Transaction rejected in wallet.",
    "User denied": "Transaction rejected in wallet.",
    "user rejected": "Transaction rejected in wallet.",
    "User rejected the request": "Request rejected in wallet.",
    ChainNotConfigured: "Arc Testnet is not configured in this wallet.",
    SwitchChainError: "Could not switch to Arc Testnet.",
    ConnectorNotConnectedError: "Wallet is not connected.",
    ConnectorAlreadyConnectedError: "Wallet is already connected.",
  };

  for (const [key, value] of Object.entries(map)) {
    if (message.includes(key)) return value;
  }

  if (message.length > 140) {
    return "Transaction failed. Check wallet and try again.";
  }
  return message;
}
