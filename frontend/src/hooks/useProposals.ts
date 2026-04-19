import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import type { Hex } from "viem";
import { governanceAbi } from "../abi/governance";
import { CHAIN_IDS, DEPLOYMENTS, isProposalVisible, type SupportedChainId } from "../config";
import type { MergedProposal, Proposal } from "../types";

const PAGE_LIMIT = 100n;

/// Fetch the first page of proposals from every configured chain and merge by id.
export function useProposals() {
  const { data, isLoading, error, refetch } = useReadContracts({
    contracts: CHAIN_IDS.map((chainId) => ({
      chainId,
      address: DEPLOYMENTS[chainId].governance,
      abi: governanceAbi,
      functionName: "listProposals",
      args: [0n, PAGE_LIMIT],
    })),
    allowFailure: true,
    query: { refetchInterval: 15_000 },
  });

  const merged = useMemo<MergedProposal[]>(() => {
    if (!data) return [];
    const map = new Map<Hex, MergedProposal>();
    data.forEach((res, i) => {
      if (res.status !== "success") return;
      const chainId = CHAIN_IDS[i] as SupportedChainId;
      const page = res.result as unknown as readonly Proposal[];
      for (const p of page) {
        const existing = map.get(p.id);
        if (existing) {
          existing.perChain[chainId] = p;
        } else {
          map.set(p.id, {
            id: p.id,
            title: p.title,
            description: p.description,
            creator: p.creator,
            startTime: p.startTime,
            endTime: p.endTime,
            tallyAvailableAt: p.tallyAvailableAt,
            perChain: { [chainId]: p } as MergedProposal["perChain"],
          });
        }
      }
    });
    return [...map.values()]
      .filter((p) => isProposalVisible(p.startTime))
      .sort((a, b) => {
        if (b.endTime !== a.endTime) return Number(b.endTime - a.endTime);
        return Number(b.startTime - a.startTime);
      });
  }, [data]);

  return { proposals: merged, isLoading, error, refetch };
}
