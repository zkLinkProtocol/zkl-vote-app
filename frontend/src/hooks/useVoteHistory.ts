import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import type { Address, Hex } from "viem";
import { governanceAbi } from "../abi/governance";
import { CHAIN_IDS, DEPLOYMENTS, type SupportedChainId } from "../config";

export interface VoteHistoryEntry {
  chainId: SupportedChainId;
  voter: Address;
  choice: 1 | 2 | 3;
  timestamp: bigint;
  blockNumber: bigint;
}

interface ChainRecord {
  voter: Address;
  choice: number;
  timestamp: bigint;
  blockNumber: bigint;
}

const PAGE_LIMIT = 200n;

/// Paginated vote history from the on-chain `_voteHistory` storage.
/// This replaces the older approach of scanning `VoteCast` logs on an RPC,
/// which was slow and broke on unreliable mainnet RPCs.
export function useVoteHistory(proposalId: Hex | undefined) {
  const enabled = !!proposalId;

  const { data, isLoading, error, refetch } = useReadContracts({
    contracts: enabled
      ? CHAIN_IDS.map((chainId) => ({
          chainId,
          address: DEPLOYMENTS[chainId].governance,
          abi: governanceAbi,
          functionName: "getVoteHistory" as const,
          args: [proposalId!, 0n, PAGE_LIMIT] as const,
        }))
      : [],
    allowFailure: true,
    query: { enabled, refetchInterval: 10_000 },
  });

  const entries = useMemo<VoteHistoryEntry[]>(() => {
    if (!data) return [];
    const out: VoteHistoryEntry[] = [];
    data.forEach((res, i) => {
      if (res.status !== "success") return;
      const chainId = CHAIN_IDS[i] as SupportedChainId;
      const page = res.result as unknown as readonly ChainRecord[];
      for (const r of page) {
        if (r.choice < 1 || r.choice > 3) continue;
        out.push({
          chainId,
          voter: r.voter,
          choice: r.choice as 1 | 2 | 3,
          timestamp: r.timestamp,
          blockNumber: r.blockNumber,
        });
      }
    });
    // newest-first across all chains
    out.sort((a, b) => {
      if (a.timestamp !== b.timestamp) return Number(b.timestamp - a.timestamp);
      return Number(b.blockNumber - a.blockNumber);
    });
    return out;
  }, [data]);

  return { entries, isLoading, error, refetch };
}
