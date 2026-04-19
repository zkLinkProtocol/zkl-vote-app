import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import type { Hex } from "viem";
import { governanceAbi } from "../abi/governance";
import { CHAIN_IDS, DEPLOYMENTS, isProposalVisible, type SupportedChainId } from "../config";
import type { MergedProposal, Proposal } from "../types";

export function useProposal(id: Hex | undefined) {
  const enabled = !!id;

  const { data, isLoading, error, refetch } = useReadContracts({
    contracts: enabled
      ? CHAIN_IDS.map((chainId) => ({
          chainId,
          address: DEPLOYMENTS[chainId].governance,
          abi: governanceAbi,
          functionName: "getProposal",
          args: [id!],
        }))
      : [],
    allowFailure: true,
    query: { enabled, refetchInterval: 8_000 },
  });

  const merged = useMemo<MergedProposal | null>(() => {
    if (!id || !data) return null;
    let out: MergedProposal | null = null;
    data.forEach((res, i) => {
      if (res.status !== "success") return;
      const chainId = CHAIN_IDS[i] as SupportedChainId;
      const p = res.result as unknown as Proposal;
      if (!out) {
        out = {
          id: p.id,
          title: p.title,
          description: p.description,
          creator: p.creator,
          startTime: p.startTime,
          endTime: p.endTime,
          tallyAvailableAt: p.tallyAvailableAt,
          perChain: {} as MergedProposal["perChain"],
        };
      }
      out.perChain[chainId] = p;
    });
    const merged = out as MergedProposal | null;
    if (merged && !isProposalVisible(merged.startTime)) return null;
    return merged;
  }, [id, data]);

  return { proposal: merged, isLoading, error, refetch };
}
