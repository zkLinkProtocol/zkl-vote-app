import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import type { Hex } from "viem";
import { governanceAbi } from "../abi/governance";
import { CHAIN_IDS, DEPLOYMENTS, type SupportedChainId } from "../config";
import type { LiveTally, MergedProposal } from "../types";

/// Fetch live per-chain tallies for every proposal and return fused totals.
/// For proposals tallied on every chain, uses the finalised numbers on-chain
/// (more authoritative than reading balanceOf again).
export function useFusedTallies(proposals: MergedProposal[]) {
  const contracts = useMemo(() => {
    const out: { chainId: SupportedChainId; proposalId: Hex }[] = [];
    for (const p of proposals) {
      for (const cid of CHAIN_IDS) {
        if (!p.perChain[cid]) continue;
        out.push({ chainId: cid, proposalId: p.id });
      }
    }
    return out;
  }, [proposals]);

  const { data } = useReadContracts({
    contracts: contracts.map(({ chainId, proposalId }) => ({
      chainId,
      address: DEPLOYMENTS[chainId].governance,
      abi: governanceAbi,
      functionName: "getLiveTally" as const,
      args: [proposalId],
    })),
    allowFailure: true,
    query: { enabled: contracts.length > 0, refetchInterval: 15_000 },
  });

  return useMemo(() => {
    const fused = new Map<Hex, LiveTally>();
    for (const p of proposals) {
      fused.set(p.id, { forVotes: 0n, againstVotes: 0n, abstainVotes: 0n, totalVoters: 0n });
    }
    contracts.forEach((c, i) => {
      const res = data?.[i];
      if (res?.status !== "success") return;
      const [f, a, b, v] = res.result as unknown as readonly [bigint, bigint, bigint, bigint];
      const prev = fused.get(c.proposalId)!;
      fused.set(c.proposalId, {
        forVotes: prev.forVotes + f,
        againstVotes: prev.againstVotes + a,
        abstainVotes: prev.abstainVotes + b,
        totalVoters: prev.totalVoters + v,
      });
    });

    // Override with finalised numbers when every chain's copy is tallied.
    for (const p of proposals) {
      const chainsPresent = CHAIN_IDS.filter((c) => p.perChain[c]);
      if (chainsPresent.length === 0) continue;
      const allTallied = chainsPresent.every((c) => p.perChain[c]!.tallied);
      if (!allTallied) continue;
      let f = 0n, a = 0n, b = 0n;
      for (const c of chainsPresent) {
        const pp = p.perChain[c]!;
        f += pp.finalFor; a += pp.finalAgainst; b += pp.finalAbstain;
      }
      const prev = fused.get(p.id)!;
      fused.set(p.id, { forVotes: f, againstVotes: a, abstainVotes: b, totalVoters: prev.totalVoters });
    }
    return fused;
  }, [proposals, data, contracts]);
}
