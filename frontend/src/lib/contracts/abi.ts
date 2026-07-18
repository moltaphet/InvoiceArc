/**
 * InvoiceArc ABI — generated from Foundry artifact `out/InvoiceArc.sol/InvoiceArc.json`.
 * Keep in sync when the Solidity interface changes.
 */
export const invoiceArcAbi = [
  {
    type: "function",
    name: "createInvoice",
    inputs: [
      { name: "recipient", type: "address", internalType: "address" },
      { name: "amount", type: "uint256", internalType: "uint256" },
      { name: "description", type: "string", internalType: "string" },
    ],
    outputs: [{ name: "invoiceId", type: "uint256", internalType: "uint256" }],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "getCreatorInvoiceCount",
    inputs: [{ name: "creator", type: "address", internalType: "address" }],
    outputs: [{ name: "count", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getInvoice",
    inputs: [{ name: "invoiceId", type: "uint256", internalType: "uint256" }],
    outputs: [
      {
        name: "invoice",
        type: "tuple",
        internalType: "struct InvoiceArc.Invoice",
        components: [
          { name: "id", type: "uint256", internalType: "uint256" },
          { name: "creator", type: "address", internalType: "address" },
          { name: "recipient", type: "address", internalType: "address" },
          { name: "amount", type: "uint256", internalType: "uint256" },
          { name: "description", type: "string", internalType: "string" },
          {
            name: "status",
            type: "uint8",
            internalType: "enum InvoiceArc.Status",
          },
          { name: "createdAt", type: "uint64", internalType: "uint64" },
          { name: "paidAt", type: "uint64", internalType: "uint64" },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getInvoiceIdsByCreator",
    inputs: [{ name: "creator", type: "address", internalType: "address" }],
    outputs: [{ name: "ids", type: "uint256[]", internalType: "uint256[]" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getInvoicesByCreator",
    inputs: [{ name: "creator", type: "address", internalType: "address" }],
    outputs: [
      {
        name: "invoices",
        type: "tuple[]",
        internalType: "struct InvoiceArc.Invoice[]",
        components: [
          { name: "id", type: "uint256", internalType: "uint256" },
          { name: "creator", type: "address", internalType: "address" },
          { name: "recipient", type: "address", internalType: "address" },
          { name: "amount", type: "uint256", internalType: "uint256" },
          { name: "description", type: "string", internalType: "string" },
          {
            name: "status",
            type: "uint8",
            internalType: "enum InvoiceArc.Status",
          },
          { name: "createdAt", type: "uint64", internalType: "uint64" },
          { name: "paidAt", type: "uint64", internalType: "uint64" },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "invoiceCount",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "isPaid",
    inputs: [{ name: "invoiceId", type: "uint256", internalType: "uint256" }],
    outputs: [{ name: "paid", type: "bool", internalType: "bool" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "payInvoice",
    inputs: [{ name: "invoiceId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "payable",
  },
  {
    type: "event",
    name: "InvoiceCreated",
    inputs: [
      {
        name: "invoiceId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "creator",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "recipient",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "amount",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "description",
        type: "string",
        indexed: false,
        internalType: "string",
      },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "InvoicePaid",
    inputs: [
      {
        name: "invoiceId",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "payer",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "recipient",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "amount",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  { type: "error", name: "EmptyDescription", inputs: [] },
  { type: "error", name: "IncorrectPaymentAmount", inputs: [] },
  { type: "error", name: "InvalidAmount", inputs: [] },
  { type: "error", name: "InvalidRecipient", inputs: [] },
  { type: "error", name: "InvoiceAlreadyPaid", inputs: [] },
  { type: "error", name: "InvoiceNotFound", inputs: [] },
  { type: "error", name: "TransferFailed", inputs: [] },
] as const;

export type InvoiceArcAbi = typeof invoiceArcAbi;
