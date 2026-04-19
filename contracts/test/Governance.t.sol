// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Governance, IERC20} from "../src/Governance.sol";

contract MockZKL {
    mapping(address => uint256) public balanceOf;
    function set(address a, uint256 v) external { balanceOf[a] = v; }
}

contract GovernanceTest is Test {
    Governance gov;
    MockZKL zkl;
    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address carol = address(0xCA401);

    uint64 startTime;
    uint64 endTime;

    function setUp() public {
        zkl = new MockZKL();
        // alice is the owner in all tests unless otherwise noted
        gov = new Governance(IERC20(address(zkl)), alice);
        vm.warp(1_000_000);
        startTime = uint64(block.timestamp + 60);
        endTime = startTime + 1 days;
    }

    function _create(address who) internal returns (bytes32 id) {
        vm.prank(who);
        id = gov.createProposal("T", "D", startTime, endTime);
    }

    function test_onlyOwner_can_createProposal() public {
        vm.prank(bob);
        vm.expectRevert(Governance.NotOwner.selector);
        gov.createProposal("T", "D", startTime, endTime);
        // owner succeeds
        _create(alice);
        assertEq(gov.proposalCount(), 1);
    }

    function test_onlyOwner_can_mirrorProposal() public {
        vm.prank(bob);
        vm.expectRevert(Governance.NotOwner.selector);
        gov.mirrorProposal(carol, "T", "D", startTime, endTime);
    }

    function test_transferOwnership() public {
        vm.prank(bob);
        vm.expectRevert(Governance.NotOwner.selector);
        gov.transferOwnership(bob);

        vm.prank(alice);
        gov.transferOwnership(bob);
        assertEq(gov.owner(), bob);

        // alice can no longer create
        vm.prank(alice);
        vm.expectRevert(Governance.NotOwner.selector);
        gov.createProposal("T", "D", startTime, endTime);

        // bob now can
        vm.prank(bob);
        gov.createProposal("T", "D", startTime, endTime);
    }

    function test_constructor_rejects_zero_owner_or_zkl() public {
        vm.expectRevert(Governance.ZeroAddress.selector);
        new Governance(IERC20(address(zkl)), address(0));
        vm.expectRevert(Governance.ZeroAddress.selector);
        new Governance(IERC20(address(0)), alice);
    }

    function test_createProposal_emits_and_indexes() public {
        bytes32 id = _create(alice);
        assertEq(gov.proposalCount(), 1);
        Governance.Proposal memory p = gov.getProposal(id);
        assertEq(p.creator, alice);
        assertEq(p.startTime, startTime);
        assertEq(p.endTime, endTime);
        assertEq(p.tallyAvailableAt, endTime + gov.TALLY_COOLDOWN());
        assertEq(uint8(gov.getState(id)), uint8(Governance.State.Pending));
    }

    function test_createProposal_rejects_bad_input() public {
        vm.startPrank(alice);
        vm.expectRevert(Governance.InvalidTitle.selector);
        gov.createProposal("", "D", startTime, endTime);

        vm.expectRevert(Governance.InvalidWindow.selector);
        gov.createProposal("T", "D", uint64(block.timestamp - 1), endTime);

        vm.expectRevert(Governance.InvalidWindow.selector);
        gov.createProposal("T", "D", startTime, startTime);
        vm.stopPrank();
    }

    function test_createProposal_duplicate_reverts() public {
        _create(alice);
        vm.prank(alice);
        vm.expectRevert(Governance.AlreadyExists.selector);
        gov.createProposal("T", "D", startTime, endTime);
    }

    function test_id_is_deterministic_and_chain_agnostic() public {
        bytes32 id1 = _create(alice);
        // same params on a hypothetical second chain must produce same id
        bytes32 expected = keccak256(abi.encode(alice, "T", "D", startTime, endTime));
        assertEq(id1, expected);
    }

    function test_mirrorProposal_uses_original_creator_in_id() public {
        // Pretend alice was owner on chain A and created. Then transferred to bob,
        // and bob mirrors to chain B preserving alice as the original creator.
        vm.prank(alice);
        gov.transferOwnership(bob);
        vm.prank(bob);
        bytes32 id = gov.mirrorProposal(alice, "T", "D", startTime, endTime);
        bytes32 expected = keccak256(abi.encode(alice, "T", "D", startTime, endTime));
        assertEq(id, expected);
        Governance.Proposal memory p = gov.getProposal(id);
        assertEq(p.creator, alice);
    }

    function test_mirrorProposal_with_different_creator_yields_different_id() public {
        bytes32 idA = _create(alice);
        vm.prank(alice);
        bytes32 idB = gov.mirrorProposal(bob, "T", "D", startTime, endTime);
        assertTrue(idA != idB);
        assertEq(gov.proposalCount(), 2);
    }

    function test_castVote_and_change_choice() public {
        bytes32 id = _create(alice);
        zkl.set(bob, 100 ether);
        vm.warp(startTime + 1);

        vm.prank(bob);
        gov.castVote(id, Governance.Choice.For);
        assertEq(uint8(gov.voterChoice(id, bob)), uint8(Governance.Choice.For));
        assertEq(gov.voterCount(id), 1);
        assertEq(gov.voteHistoryCount(id), 1);

        // change choice — should NOT double-insert into voters array
        vm.prank(bob);
        gov.castVote(id, Governance.Choice.Against);
        assertEq(uint8(gov.voterChoice(id, bob)), uint8(Governance.Choice.Against));
        assertEq(gov.voterCount(id), 1);
        // But vote history keeps both records
        assertEq(gov.voteHistoryCount(id), 2);
    }

    function test_getVoteHistory_is_newest_first_and_paginated() public {
        bytes32 id = _create(alice);
        zkl.set(bob, 100 ether);
        zkl.set(carol, 100 ether);
        vm.warp(startTime + 1);

        vm.prank(bob);
        gov.castVote(id, Governance.Choice.For);
        vm.warp(startTime + 10);
        vm.prank(carol);
        gov.castVote(id, Governance.Choice.Against);
        vm.warp(startTime + 20);
        vm.prank(bob);
        gov.castVote(id, Governance.Choice.Abstain);  // bob changes mind

        assertEq(gov.voteHistoryCount(id), 3);

        Governance.VoteRecord[] memory page = gov.getVoteHistory(id, 0, 10);
        assertEq(page.length, 3);
        // Newest first: bob(Abstain) → carol(Against) → bob(For)
        assertEq(page[0].voter, bob);
        assertEq(uint8(page[0].choice), uint8(Governance.Choice.Abstain));
        assertEq(page[0].timestamp, startTime + 20);
        assertEq(page[1].voter, carol);
        assertEq(uint8(page[1].choice), uint8(Governance.Choice.Against));
        assertEq(page[1].timestamp, startTime + 10);
        assertEq(page[2].voter, bob);
        assertEq(uint8(page[2].choice), uint8(Governance.Choice.For));
        assertEq(page[2].timestamp, startTime + 1);

        // Pagination
        Governance.VoteRecord[] memory p2 = gov.getVoteHistory(id, 1, 1);
        assertEq(p2.length, 1);
        assertEq(p2[0].voter, carol);

        // Out of range
        Governance.VoteRecord[] memory p3 = gov.getVoteHistory(id, 10, 10);
        assertEq(p3.length, 0);
    }

    function test_castVote_rejects_outside_window() public {
        bytes32 id = _create(alice);
        zkl.set(bob, 100 ether);

        // before start
        vm.prank(bob);
        vm.expectRevert(Governance.NotActive.selector);
        gov.castVote(id, Governance.Choice.For);

        // at endTime (exclusive)
        vm.warp(endTime);
        vm.prank(bob);
        vm.expectRevert(Governance.NotActive.selector);
        gov.castVote(id, Governance.Choice.For);
    }

    function test_castVote_rejects_none() public {
        bytes32 id = _create(alice);
        vm.warp(startTime + 1);
        vm.prank(bob);
        vm.expectRevert(Governance.InvalidChoice.selector);
        gov.castVote(id, Governance.Choice.None);
    }

    function test_tally_respects_cooldown() public {
        bytes32 id = _create(alice);
        zkl.set(bob, 100 ether);
        vm.warp(startTime + 1);
        vm.prank(bob);
        gov.castVote(id, Governance.Choice.For);

        // at endTime — still in cooldown
        vm.warp(endTime);
        vm.expectRevert(Governance.CooldownNotPassed.selector);
        gov.tally(id);

        // 1s before cooldown end
        vm.warp(endTime + gov.TALLY_COOLDOWN() - 1);
        vm.expectRevert(Governance.CooldownNotPassed.selector);
        gov.tally(id);

        // exactly cooldown end
        vm.warp(endTime + gov.TALLY_COOLDOWN());
        gov.tally(id);
        Governance.Proposal memory p = gov.getProposal(id);
        assertTrue(p.tallied);
        assertEq(p.finalFor, 100 ether);
    }

    function test_tally_uses_current_balance_not_at_vote_time() public {
        bytes32 id = _create(alice);
        zkl.set(bob, 100 ether);
        vm.warp(startTime + 1);
        vm.prank(bob);
        gov.castVote(id, Governance.Choice.For);

        // bob transfers all ZKL away before tally → his vote evaporates
        zkl.set(bob, 0);

        vm.warp(endTime + gov.TALLY_COOLDOWN());
        gov.tally(id);
        Governance.Proposal memory p = gov.getProposal(id);
        assertEq(p.finalFor, 0);
    }

    function test_tally_only_once() public {
        bytes32 id = _create(alice);
        vm.warp(endTime + gov.TALLY_COOLDOWN());
        gov.tally(id);
        vm.expectRevert(Governance.AlreadyTallied.selector);
        gov.tally(id);
    }

    function test_getLiveTally_reflects_current_balances() public {
        bytes32 id = _create(alice);
        zkl.set(bob, 100 ether);
        zkl.set(carol, 50 ether);
        vm.warp(startTime + 1);
        vm.prank(bob);
        gov.castVote(id, Governance.Choice.For);
        vm.prank(carol);
        gov.castVote(id, Governance.Choice.Against);

        (uint256 f, uint256 a, uint256 b, uint256 tv) = gov.getLiveTally(id);
        assertEq(f, 100 ether);
        assertEq(a, 50 ether);
        assertEq(b, 0);
        assertEq(tv, 2);
    }

    function test_listProposals_newest_first_pagination() public {
        for (uint256 i = 0; i < 5; ++i) {
            vm.prank(alice);
            gov.createProposal(
                string(abi.encodePacked("T", vm.toString(i))),
                "D",
                startTime,
                endTime
            );
        }
        Governance.Proposal[] memory page = gov.listProposals(0, 2);
        assertEq(page.length, 2);
        assertEq(page[0].title, "T4");
        assertEq(page[1].title, "T3");

        page = gov.listProposals(3, 10);
        assertEq(page.length, 2);
        assertEq(page[0].title, "T1");
        assertEq(page[1].title, "T0");

        page = gov.listProposals(100, 10);
        assertEq(page.length, 0);
    }

    /// @notice The headline gas test — 100 voters must tally in a reasonable budget.
    function test_tally_gas_100_voters() public {
        bytes32 id = _create(alice);
        vm.warp(startTime + 1);

        for (uint256 i = 0; i < 100; ++i) {
            address v = address(uint160(0x1000 + i));
            zkl.set(v, (i + 1) * 1 ether);
            Governance.Choice c;
            uint256 m = i % 3;
            if (m == 0) c = Governance.Choice.For;
            else if (m == 1) c = Governance.Choice.Against;
            else c = Governance.Choice.Abstain;
            vm.prank(v);
            gov.castVote(id, c);
        }

        vm.warp(endTime + gov.TALLY_COOLDOWN());
        uint256 gasBefore = gasleft();
        gov.tally(id);
        uint256 used = gasBefore - gasleft();
        emit log_named_uint("tally gas (100 voters)", used);
        assertLt(used, 1_000_000);
    }
}
