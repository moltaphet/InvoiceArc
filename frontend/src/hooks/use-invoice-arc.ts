"use client";

/**
 * Unified InvoiceArc contract hook.
 *
 * - createInvoice(recipient, amount, description)
 * - payInvoice(invoiceId)
 * - getInvoice(invoiceId)          → useGetInvoice / useInvoice
 * - getInvoicesByCreator(creator)  → useGetInvoicesByCreator / useMyInvoices
 * - isPaid(invoiceId)              → useIsPaid
 */

import { useCallback } from "react";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import {
  decodeEventLog,
  type Address,
  type Hash,
  isAddress,
} from "viem";
import {
  contractConfig,
  isContractConfigured,
  INVOICE_ARC_ADDRESS,
  ARC_CHAIN_ID,
} from "@/lib/contracts/config";
import { invoiceArcAbi } from "@/lib/contracts/abi";
import {
  friendlyError,
  mapInvoice,
  parseUsdc,
  type InvoiceView,
} from "@/lib/format";
import { useWallet } from "@/hooks/use-wallet";

/* ------------------------------------------------------------------ */
/*  Writes                                                             */
/* ------------------------------------------------------------------ */

export interface CreateInvoiceParams {
  recipient: string;
  /** Human amount in USDC, e.g. "10.5" */
  amount: string;
  description: string;
}

export function useCreateInvoice() {
  const { address, isConnected } = useAccount();
  const { ensureArcChain, isWrongNetwork, isArcNetwork } = useWallet();
  const queryClient = useQueryClient();

  const {
    writeContractAsync,
    data: hash,
    isPending: isWriting,
    error: writeError,
    reset,
  } = useWriteContract();

  const {
    data: receipt,
    isLoading: isConfirming,
    isSuccess,
  } = useWaitForTransactionReceipt({
    hash,
    query: {
      enabled: Boolean(hash),
    },
  });

  const invoiceId = (() => {
    if (!receipt) return undefined;
    for (const log of receipt.logs) {
      try {
        if (
          log.address.toLowerCase() !== INVOICE_ARC_ADDRESS.toLowerCase()
        ) {
          continue;
        }
        const decoded = decodeEventLog({
          abi: invoiceArcAbi,
          data: log.data,
          topics: log.topics,
        });
        if (decoded.eventName === "InvoiceCreated") {
          return decoded.args.invoiceId as bigint;
        }
      } catch {
        // non-matching log
      }
    }
    return undefined;
  })();

  const createInvoice = useCallback(
    async (
      params: CreateInvoiceParams,
    ): Promise<{ hash: Hash; invoiceId?: bigint }> => {
      if (!isContractConfigured) {
        throw new Error("InvoiceArc contract address is not configured.");
      }
      if (!isConnected || !address) {
        throw new Error("Connect your wallet first.");
      }

      await ensureArcChain();

      if (!isAddress(params.recipient)) {
        throw new Error("Enter a valid recipient address (0x…).");
      }
      const amountWei = parseUsdc(params.amount);
      if (amountWei <= 0n) {
        throw new Error("Amount must be greater than zero.");
      }
      const description = params.description.trim();
      if (!description) {
        throw new Error("Description cannot be empty.");
      }

      const txHash = await writeContractAsync({
        address: contractConfig.address,
        abi: contractConfig.abi,
        functionName: "createInvoice",
        args: [params.recipient as Address, amountWei, description],
        chainId: ARC_CHAIN_ID,
      });

      // Invalidate creator lists after confirmation (best-effort)
      void queryClient.invalidateQueries({ queryKey: ["readContract"] });

      return { hash: txHash };
    },
    [address, ensureArcChain, isConnected, queryClient, writeContractAsync],
  );

  return {
    createInvoice,
    hash,
    receipt,
    invoiceId,
    isPending: isWriting || isConfirming,
    isWriting,
    isConfirming,
    isSuccess,
    isWrongNetwork,
    isArcNetwork,
    error: writeError ? friendlyError(writeError) : null,
    reset,
    contractAddress: INVOICE_ARC_ADDRESS,
  };
}

export function usePayInvoice() {
  const { address, isConnected } = useAccount();
  const { ensureArcChain, isWrongNetwork, isArcNetwork, refetchBalance } =
    useWallet();
  const queryClient = useQueryClient();

  const {
    writeContractAsync,
    data: hash,
    isPending: isWriting,
    error: writeError,
    reset,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
    query: { enabled: Boolean(hash) },
  });

  const payInvoice = useCallback(
    async (invoiceId: bigint, amountWei: bigint): Promise<Hash> => {
      if (!isContractConfigured) {
        throw new Error("InvoiceArc contract address is not configured.");
      }
      if (!isConnected || !address) {
        throw new Error("Connect your wallet first.");
      }
      if (invoiceId <= 0n) {
        throw new Error("Invalid invoice ID.");
      }
      if (amountWei <= 0n) {
        throw new Error("Invalid payment amount.");
      }

      await ensureArcChain();

      const txHash = await writeContractAsync({
        address: contractConfig.address,
        abi: contractConfig.abi,
        functionName: "payInvoice",
        args: [invoiceId],
        value: amountWei,
        chainId: ARC_CHAIN_ID,
      });

      void queryClient.invalidateQueries({ queryKey: ["readContract"] });
      refetchBalance();

      return txHash;
    },
    [
      address,
      ensureArcChain,
      isConnected,
      queryClient,
      refetchBalance,
      writeContractAsync,
    ],
  );

  return {
    payInvoice,
    hash,
    isPending: isWriting || isConfirming,
    isWriting,
    isConfirming,
    isSuccess,
    isWrongNetwork,
    isArcNetwork,
    error: writeError ? friendlyError(writeError) : null,
    reset,
    contractAddress: INVOICE_ARC_ADDRESS,
  };
}

/* ------------------------------------------------------------------ */
/*  Reads                                                              */
/* ------------------------------------------------------------------ */

/** getInvoice(invoiceId) */
export function useGetInvoice(invoiceId: bigint | undefined) {
  const enabled =
    isContractConfigured && invoiceId !== undefined && invoiceId > 0n;

  const query = useReadContract({
    address: contractConfig.address,
    abi: contractConfig.abi,
    functionName: "getInvoice",
    args: invoiceId !== undefined ? [invoiceId] : undefined,
    chainId: ARC_CHAIN_ID,
    query: {
      enabled,
      retry: false,
      staleTime: 4_000,
    },
  });

  const invoice: InvoiceView | undefined = query.data
    ? mapInvoice(query.data)
    : undefined;

  return {
    ...query,
    invoice,
    notFound: Boolean(enabled && query.isError),
    contractAddress: INVOICE_ARC_ADDRESS,
  };
}

/** Alias */
export const useInvoice = useGetInvoice;

/** getInvoicesByCreator(creator) */
export function useGetInvoicesByCreator(creator?: Address) {
  const enabled = Boolean(isContractConfigured && creator && isAddress(creator));

  const query = useReadContract({
    address: contractConfig.address,
    abi: contractConfig.abi,
    functionName: "getInvoicesByCreator",
    args: creator ? [creator] : undefined,
    chainId: ARC_CHAIN_ID,
    query: {
      enabled,
      staleTime: 4_000,
    },
  });

  const invoices: InvoiceView[] = (query.data ?? []).map(mapInvoice);

  return {
    ...query,
    invoices,
    contractAddress: INVOICE_ARC_ADDRESS,
  };
}

/** Connected wallet's invoices */
export function useMyInvoices() {
  const { address, isConnected } = useAccount();
  const result = useGetInvoicesByCreator(address);

  return {
    ...result,
    isConnected,
    address,
  };
}

/** isPaid(invoiceId) */
export function useIsPaid(invoiceId: bigint | undefined) {
  const enabled =
    isContractConfigured && invoiceId !== undefined && invoiceId > 0n;

  const query = useReadContract({
    address: contractConfig.address,
    abi: contractConfig.abi,
    functionName: "isPaid",
    args: invoiceId !== undefined ? [invoiceId] : undefined,
    chainId: ARC_CHAIN_ID,
    query: {
      enabled,
      retry: false,
      staleTime: 4_000,
    },
  });

  return {
    ...query,
    isPaid: query.data === true,
    contractAddress: INVOICE_ARC_ADDRESS,
  };
}

/** Contract metadata for UI footers / explorers. */
export function useInvoiceArcMeta() {
  return {
    contractAddress: INVOICE_ARC_ADDRESS,
    isConfigured: isContractConfigured,
    chainId: ARC_CHAIN_ID,
  };
}
