// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {Governance, IERC20} from "../src/Governance.sol";

/// @notice Deploy Governance with ZKL token address from env `ZKL_ADDRESS`.
/// @dev Usage:
///   forge script script/Deploy.s.sol --rpc-url $NOVA_RPC_URL --broadcast
///   forge script script/Deploy.s.sol --rpc-url $MAINNET_RPC_URL --broadcast
contract Deploy is Script {
    function run() external returns (Governance gov) {
        address zklAddr = vm.envAddress("ZKL_ADDRESS");
        address ownerAddr = vm.envAddress("OWNER_ADDRESS");
        require(zklAddr != address(0), "ZKL_ADDRESS not set");
        require(ownerAddr != address(0), "OWNER_ADDRESS not set");

        vm.startBroadcast();
        gov = new Governance(IERC20(zklAddr), ownerAddr);
        vm.stopBroadcast();

        console.log("Governance deployed at:", address(gov));
        console.log("Bound to ZKL token:    ", zklAddr);
        console.log("Owner:                 ", ownerAddr);
        console.log("Chain ID:              ", block.chainid);
    }
}
