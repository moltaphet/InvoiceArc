// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {InvoiceArc} from "../src/InvoiceArc.sol";

/**
 * @title InvoiceArcTest
 * @notice Comprehensive unit tests for {InvoiceArc}.
 */
contract InvoiceArcTest is Test {
    InvoiceArc internal invoice;

    address internal creator = makeAddr("creator");
    address internal recipient = makeAddr("recipient");
    address internal payer = makeAddr("payer");
    address internal other = makeAddr("other");

    uint256 internal constant AMOUNT = 100e18; // 100 native USDC (18 decimals on Arc)
    string internal constant DESCRIPTION = "Consulting services - March 2026";

    event InvoiceCreated(
        uint256 indexed invoiceId,
        address indexed creator,
        address indexed recipient,
        uint256 amount,
        string description
    );

    event InvoicePaid(
        uint256 indexed invoiceId,
        address indexed payer,
        address indexed recipient,
        uint256 amount
    );

    function setUp() public {
        invoice = new InvoiceArc();

        // Fund payer for payment tests
        vm.deal(payer, 1_000e18);
        vm.deal(other, 1_000e18);
    }

    /*//////////////////////////////////////////////////////////////
                            CREATE INVOICE
    //////////////////////////////////////////////////////////////*/

    function test_createInvoice_success() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        assertEq(id, 1);
        assertEq(invoice.invoiceCount(), 1);

        InvoiceArc.Invoice memory inv = invoice.getInvoice(id);
        assertEq(inv.id, 1);
        assertEq(inv.creator, creator);
        assertEq(inv.recipient, recipient);
        assertEq(inv.amount, AMOUNT);
        assertEq(inv.description, DESCRIPTION);
        assertEq(uint8(inv.status), uint8(InvoiceArc.Status.Unpaid));
        assertEq(inv.createdAt, uint64(block.timestamp));
        assertEq(inv.paidAt, 0);
    }

    function test_createInvoice_emitsEvent() public {
        vm.expectEmit(true, true, true, true);
        emit InvoiceCreated(1, creator, recipient, AMOUNT, DESCRIPTION);

        vm.prank(creator);
        invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);
    }

    function test_createInvoice_incrementsIds() public {
        vm.startPrank(creator);
        uint256 id1 = invoice.createInvoice(recipient, AMOUNT, "First");
        uint256 id2 = invoice.createInvoice(recipient, AMOUNT * 2, "Second");
        vm.stopPrank();

        assertEq(id1, 1);
        assertEq(id2, 2);
        assertEq(invoice.invoiceCount(), 2);
    }

    function test_createInvoice_revert_zeroRecipient() public {
        vm.prank(creator);
        vm.expectRevert(InvoiceArc.InvalidRecipient.selector);
        invoice.createInvoice(address(0), AMOUNT, DESCRIPTION);
    }

    function test_createInvoice_revert_zeroAmount() public {
        vm.prank(creator);
        vm.expectRevert(InvoiceArc.InvalidAmount.selector);
        invoice.createInvoice(recipient, 0, DESCRIPTION);
    }

    function test_createInvoice_revert_emptyDescription() public {
        vm.prank(creator);
        vm.expectRevert(InvoiceArc.EmptyDescription.selector);
        invoice.createInvoice(recipient, AMOUNT, "");
    }

    /*//////////////////////////////////////////////////////////////
                             PAY INVOICE
    //////////////////////////////////////////////////////////////*/

    function test_payInvoice_happyPath() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        uint256 recipientBefore = recipient.balance;

        vm.prank(payer);
        invoice.payInvoice{value: AMOUNT}(id);

        InvoiceArc.Invoice memory inv = invoice.getInvoice(id);
        assertEq(uint8(inv.status), uint8(InvoiceArc.Status.Paid));
        assertEq(inv.paidAt, uint64(block.timestamp));
        assertEq(recipient.balance, recipientBefore + AMOUNT);
        assertTrue(invoice.isPaid(id));
    }

    function test_payInvoice_emitsEvent() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        vm.expectEmit(true, true, true, true);
        emit InvoicePaid(id, payer, recipient, AMOUNT);

        vm.prank(payer);
        invoice.payInvoice{value: AMOUNT}(id);
    }

    function test_payInvoice_anyoneCanPay() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        // `other` pays, not creator or recipient
        vm.prank(other);
        invoice.payInvoice{value: AMOUNT}(id);

        assertTrue(invoice.isPaid(id));
        assertEq(recipient.balance, AMOUNT);
    }

    function test_payInvoice_revert_alreadyPaid() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        vm.prank(payer);
        invoice.payInvoice{value: AMOUNT}(id);

        vm.prank(other);
        vm.expectRevert(InvoiceArc.InvoiceAlreadyPaid.selector);
        invoice.payInvoice{value: AMOUNT}(id);
    }

    function test_payInvoice_revert_wrongAmount_tooLow() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        vm.prank(payer);
        vm.expectRevert(InvoiceArc.IncorrectPaymentAmount.selector);
        invoice.payInvoice{value: AMOUNT - 1}(id);
    }

    function test_payInvoice_revert_wrongAmount_tooHigh() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        vm.prank(payer);
        vm.expectRevert(InvoiceArc.IncorrectPaymentAmount.selector);
        invoice.payInvoice{value: AMOUNT + 1}(id);
    }

    function test_payInvoice_revert_zeroValue() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        vm.prank(payer);
        vm.expectRevert(InvoiceArc.IncorrectPaymentAmount.selector);
        invoice.payInvoice{value: 0}(id);
    }

    function test_payInvoice_revert_notFound() public {
        vm.prank(payer);
        vm.expectRevert(InvoiceArc.InvoiceNotFound.selector);
        invoice.payInvoice{value: AMOUNT}(999);
    }

    function test_payInvoice_onlyExactAmountAccepted() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        // Underpay
        vm.prank(payer);
        vm.expectRevert(InvoiceArc.IncorrectPaymentAmount.selector);
        invoice.payInvoice{value: AMOUNT / 2}(id);

        // Overpay
        vm.prank(payer);
        vm.expectRevert(InvoiceArc.IncorrectPaymentAmount.selector);
        invoice.payInvoice{value: AMOUNT * 2}(id);

        // Exact — succeeds
        vm.prank(payer);
        invoice.payInvoice{value: AMOUNT}(id);
        assertTrue(invoice.isPaid(id));
    }

    /*//////////////////////////////////////////////////////////////
                            VIEW FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    function test_getInvoice_revert_notFound() public {
        vm.expectRevert(InvoiceArc.InvoiceNotFound.selector);
        invoice.getInvoice(1);
    }

    function test_getInvoiceIdsByCreator() public {
        vm.startPrank(creator);
        invoice.createInvoice(recipient, AMOUNT, "A");
        invoice.createInvoice(recipient, AMOUNT, "B");
        vm.stopPrank();

        // Different creator
        vm.prank(other);
        invoice.createInvoice(recipient, AMOUNT, "C");

        uint256[] memory ids = invoice.getInvoiceIdsByCreator(creator);
        assertEq(ids.length, 2);
        assertEq(ids[0], 1);
        assertEq(ids[1], 2);

        uint256[] memory otherIds = invoice.getInvoiceIdsByCreator(other);
        assertEq(otherIds.length, 1);
        assertEq(otherIds[0], 3);

        uint256[] memory empty = invoice.getInvoiceIdsByCreator(payer);
        assertEq(empty.length, 0);
    }

    function test_getInvoicesByCreator() public {
        vm.startPrank(creator);
        invoice.createInvoice(recipient, 10e18, "Alpha");
        invoice.createInvoice(recipient, 20e18, "Beta");
        vm.stopPrank();

        InvoiceArc.Invoice[] memory invoices = invoice.getInvoicesByCreator(creator);
        assertEq(invoices.length, 2);
        assertEq(invoices[0].description, "Alpha");
        assertEq(invoices[0].amount, 10e18);
        assertEq(invoices[1].description, "Beta");
        assertEq(invoices[1].amount, 20e18);
        assertEq(invoices[0].creator, creator);
        assertEq(invoices[1].creator, creator);
    }

    function test_getCreatorInvoiceCount() public {
        assertEq(invoice.getCreatorInvoiceCount(creator), 0);

        vm.prank(creator);
        invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);
        assertEq(invoice.getCreatorInvoiceCount(creator), 1);

        vm.prank(creator);
        invoice.createInvoice(recipient, AMOUNT, "Another");
        assertEq(invoice.getCreatorInvoiceCount(creator), 2);
    }

    function test_isPaid_falseThenTrue() public {
        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, AMOUNT, DESCRIPTION);

        assertFalse(invoice.isPaid(id));

        vm.prank(payer);
        invoice.payInvoice{value: AMOUNT}(id);

        assertTrue(invoice.isPaid(id));
    }

    function test_isPaid_revert_notFound() public {
        vm.expectRevert(InvoiceArc.InvoiceNotFound.selector);
        invoice.isPaid(42);
    }

    /*//////////////////////////////////////////////////////////////
                              FUZZ TESTS
    //////////////////////////////////////////////////////////////*/

    function testFuzz_createAndPay(uint256 amount) public {
        amount = bound(amount, 1, 1_000_000e18);
        vm.deal(payer, amount);

        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, amount, DESCRIPTION);

        vm.prank(payer);
        invoice.payInvoice{value: amount}(id);

        assertTrue(invoice.isPaid(id));
        assertEq(recipient.balance, amount);
    }

    function testFuzz_wrongAmountReverts(uint256 amount, uint256 payment) public {
        amount = bound(amount, 1, 1_000_000e18);
        payment = bound(payment, 0, 2_000_000e18);
        vm.assume(payment != amount);

        vm.deal(payer, payment);

        vm.prank(creator);
        uint256 id = invoice.createInvoice(recipient, amount, DESCRIPTION);

        vm.prank(payer);
        vm.expectRevert(InvoiceArc.IncorrectPaymentAmount.selector);
        invoice.payInvoice{value: payment}(id);
    }
}
