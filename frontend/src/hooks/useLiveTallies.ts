import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import type { Hex } from "viem";
import { governanceAbi } from "../abi/governance";
import { CHAIN_IDS, DEPLOYMENTS, type SupportedChainId } from "../config";
import type { LiveTally, MergedProposal } from "../types";

type TallyMap = Partial<Record<SupportedChainId, LiveTally>>;

/// For each chain where the proposal is not yet tallied, fetch live balance-weighted
/// totals. For tallied chains, reuses the final numbers already on the proposal.
export function useLiveTallies(proposal: MergedProposal | null) {
  const pending = useMemo(() => {
    if (!proposal) return [] as SupportedChainId[];
    return CHAIN_IDS.filter((cid) => {
      const p = proposal.perChain[cid];
      return p && !p.tallied;
    });
  }, [proposal]);

  const { data, isLoading, refetch } = useReadContracts({
    contracts: proposal
      ? pending.map((chainId) => ({
          chainId,
          address: DEPLOYMENTS[chainId].governance,
          abi: governanceAbi,
          functionName: "getLiveTally",
          args: [proposal.id as Hex],
        }))
      : [],
    allowFailure: true,
    query: { enabled: !!proposal && pending.length > 0, refetchInterval: 8_000 },
  });

  const tallies = useMemo<TallyMap>(() => {
    if (!proposal) return {};
    const out: TallyMap = {};
    for (const cid of CHAIN_IDS) {
      const p = proposal.perChain[cid];
      if (!p) continue;
      if (p.tallied) {
        out[cid] = {
          forVotes: p.finalFor,
          againstVotes: p.finalAgainst,
          abstainVotes: p.finalAbstain,
          totalVoters: 0n,
        };
      }
    }
    if (data) {
      data.forEach((res, i) => {
        if (res.status !== "success") return;
        const [forVotes, againstVotes, abstainVotes, totalVoters] = res.result as unknown as readonly [
          bigint, bigint, bigint, bigint,
        ];
        out[pending[i]] = { forVotes, againstVotes, abstainVotes, totalVoters };
      });
    }
    return out;
  }, [proposal, data, pending]);

  return { tallies, isLoading, refetch };
}

export function sumTallies(t: TallyMap): LiveTally {
  let forV = 0n, againstV = 0n, abstainV = 0n, voters = 0n;
  for (const v of Object.values(t) as LiveTally[]) {
    forV += v.forVotes;
    againstV += v.againstVotes;
    abstainV += v.abstainVotes;
    voters += v.totalVoters;
  }
  return { forVotes: forV, againstVotes: againstV, abstainVotes: abstainV, totalVoters: voters };
}
