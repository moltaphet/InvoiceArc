// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {InvoiceArc} from "../src/InvoiceArc.sol";

/**
 * @title Deploy
 * @notice Foundry deployment script for {InvoiceArc} on Arc Network Testnet.
 * @dev Usage:
 *      forge script script/Deploy.s.sol:Deploy --rpc-url $ARC_TESTNET_RPC_URL --broadcast -vvvv
 *
 *      Requires PRIVATE_KEY in the environment (or .env loaded via `source .env`).
 */
contract Deploy is Script {
    /**
     * @notice Deploy InvoiceArc with no constructor arguments.
     */
    function run() external returns (InvoiceArc invoiceArc) {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console2.log("========================================");
        console2.log("  InvoiceArc Deployment");
        console2.log("========================================");
        console2.log("Deployer:     ", deployer);
        console2.log("Chain ID:     ", block.chainid);
        console2.log("----------------------------------------");

        vm.startBroadcast(deployerPrivateKey);

        invoiceArc = new InvoiceArc();

        vm.stopBroadcast();

        console2.log("----------------------------------------");
        console2.log("InvoiceArc deployed at:");
        console2.logAddress(address(invoiceArc));
        console2.log("========================================");
        console2.log("Explorer:");
        console2.log(
            string.concat("https://testnet.arcscan.app/address/", vm.toString(address(invoiceArc)))
        );
        console2.log("========================================");
    }
}
