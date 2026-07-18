// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title InvoiceArc
 * @author Arc Builder Portfolio
 * @notice Simple on-chain invoice and payment system for Arc Network (native USDC).
 * @dev Payments use the native gas token (USDC on Arc). Anyone may create or pay invoices.
 *      Follows Checks-Effects-Interactions. Status transitions are one-way (Unpaid → Paid).
 */
contract InvoiceArc {
    /*//////////////////////////////////////////////////////////////
                                 ERRORS
    //////////////////////////////////////////////////////////////*/

    /// @notice Recipient address must be non-zero.
    error InvalidRecipient();

    /// @notice Invoice amount must be greater than zero.
    error InvalidAmount();

    /// @notice Description string must be non-empty.
    error EmptyDescription();

    /// @notice No invoice exists for the given ID.
    error InvoiceNotFound();

    /// @notice The invoice has already been paid.
    error InvoiceAlreadyPaid();

    /// @notice `msg.value` does not equal the invoice amount.
    error IncorrectPaymentAmount();

    /// @notice Native USDC transfer to the recipient failed.
    error TransferFailed();

    /*//////////////////////////////////////////////////////////////
                                 TYPES
    //////////////////////////////////////////////////////////////*/

    /// @notice Lifecycle status of an invoice.
    enum Status {
        Unpaid,
        Paid
    }

    /**
     * @notice On-chain invoice record.
     * @param id Unique invoice identifier (1-indexed).
     * @param creator Address that created the invoice.
     * @param recipient Address that receives funds when the invoice is paid.
     * @param amount Exact native USDC amount required for payment.
     * @param description Human-readable invoice description.
     * @param status Current payment status.
     * @param createdAt Unix timestamp of creation.
     * @param paidAt Unix timestamp of payment (0 if unpaid).
     */
    struct Invoice {
        uint256 id;
        address creator;
        address recipient;
        uint256 amount;
        string description;
        Status status;
        uint64 createdAt;
        uint64 paidAt;
    }

    /*//////////////////////////////////////////////////////////////
                                 EVENTS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Emitted when a new invoice is created.
     * @param invoiceId Unique invoice identifier.
     * @param creator Address that created the invoice.
     * @param recipient Address that will receive payment.
     * @param amount Exact amount required in native USDC.
     * @param description Invoice description.
     */
    event InvoiceCreated(
        uint256 indexed invoiceId,
        address indexed creator,
        address indexed recipient,
        uint256 amount,
        string description
    );

    /**
     * @notice Emitted when an invoice is paid in full.
     * @param invoiceId Unique invoice identifier.
     * @param payer Address that sent the payment.
     * @param recipient Address that received the funds.
     * @param amount Amount paid in native USDC.
     */
    event InvoicePaid(
        uint256 indexed invoiceId,
        address indexed payer,
        address indexed recipient,
        uint256 amount
    );

    /*//////////////////////////////////////////////////////////////
                                 STORAGE
    //////////////////////////////////////////////////////////////*/

    /// @notice Total number of invoices ever created (also the next ID minus one).
    uint256 public invoiceCount;

    /// @dev invoiceId => Invoice
    mapping(uint256 => Invoice) private _invoices;

    /// @dev creator => list of their invoice IDs (gas-efficient enumeration)
    mapping(address => uint256[]) private _creatorInvoiceIds;

    /*//////////////////////////////////////////////////////////////
                            EXTERNAL FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Create a new unpaid invoice.
     * @dev Assigns a sequential ID starting at 1. Emits {InvoiceCreated}.
     * @param recipient Address that will receive funds when the invoice is paid.
     * @param amount Exact native USDC amount the payer must send.
     * @param description Non-empty human-readable description.
     * @return invoiceId The newly assigned invoice identifier.
     */
    function createInvoice(address recipient, uint256 amount, string calldata description)
        external
        returns (uint256 invoiceId)
    {
        if (recipient == address(0)) revert InvalidRecipient();
        if (amount == 0) revert InvalidAmount();
        if (bytes(description).length == 0) revert EmptyDescription();

        invoiceId = ++invoiceCount;

        _invoices[invoiceId] = Invoice({
            id: invoiceId,
            creator: msg.sender,
            recipient: recipient,
            amount: amount,
            description: description,
            status: Status.Unpaid,
            createdAt: uint64(block.timestamp),
            paidAt: 0
        });

        _creatorInvoiceIds[msg.sender].push(invoiceId);

        emit InvoiceCreated(invoiceId, msg.sender, recipient, amount, description);
    }

    /**
     * @notice Pay an unpaid invoice with the exact native USDC amount.
     * @dev Uses Checks-Effects-Interactions: status is updated before the transfer.
     *      Only the exact invoice amount is accepted (`msg.value == amount`).
     * @param invoiceId Identifier of the invoice to pay.
     */
    function payInvoice(uint256 invoiceId) external payable {
        Invoice storage invoice = _invoices[invoiceId];

        // Checks
        if (invoice.id == 0) revert InvoiceNotFound();
        if (invoice.status == Status.Paid) revert InvoiceAlreadyPaid();
        if (msg.value != invoice.amount) revert IncorrectPaymentAmount();

        address recipient = invoice.recipient;
        uint256 amount = invoice.amount;

        // Effects
        invoice.status = Status.Paid;
        invoice.paidAt = uint64(block.timestamp);

        // Interactions
        (bool success,) = recipient.call{value: amount}("");
        if (!success) revert TransferFailed();

        emit InvoicePaid(invoiceId, msg.sender, recipient, amount);
    }

    /*//////////////////////////////////////////////////////////////
                             VIEW FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Return a single invoice by ID.
     * @param invoiceId Identifier of the invoice.
     * @return invoice Full invoice struct.
     */
    function getInvoice(uint256 invoiceId) external view returns (Invoice memory invoice) {
        invoice = _invoices[invoiceId];
        if (invoice.id == 0) revert InvoiceNotFound();
    }

    /**
     * @notice Return all invoice IDs created by `creator`.
     * @param creator Address of the invoice creator.
     * @return ids Array of invoice identifiers (may be empty).
     */
    function getInvoiceIdsByCreator(address creator) external view returns (uint256[] memory ids) {
        ids = _creatorInvoiceIds[creator];
    }

    /**
     * @notice Return full invoice records for all invoices created by `creator`.
     * @dev Convenience view for UIs; prefers one RPC call over N sequential `getInvoice` calls.
     * @param creator Address of the invoice creator.
     * @return invoices Array of invoice structs (may be empty).
     */
    function getInvoicesByCreator(address creator) external view returns (Invoice[] memory invoices) {
        uint256[] storage ids = _creatorInvoiceIds[creator];
        uint256 len = ids.length;
        invoices = new Invoice[](len);

        for (uint256 i = 0; i < len; ++i) {
            invoices[i] = _invoices[ids[i]];
        }
    }

    /**
     * @notice Number of invoices created by `creator`.
     * @param creator Address of the invoice creator.
     * @return count Number of invoices.
     */
    function getCreatorInvoiceCount(address creator) external view returns (uint256 count) {
        count = _creatorInvoiceIds[creator].length;
    }

    /**
     * @notice Whether the invoice exists and is paid.
     * @param invoiceId Identifier of the invoice.
     * @return paid True if the invoice exists and status is Paid.
     */
    function isPaid(uint256 invoiceId) external view returns (bool paid) {
        Invoice storage invoice = _invoices[invoiceId];
        if (invoice.id == 0) revert InvoiceNotFound();
        paid = invoice.status == Status.Paid;
    }
}
