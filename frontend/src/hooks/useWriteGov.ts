import { useWriteContract, useWaitForTransactionReceipt, useAccount, useSwitchChain } from "wagmi";
import { governanceAbi } from "../abi/governance";
import { DEPLOYMENTS, type SupportedChainId } from "../config";
import type { Address, Hex } from "viem";

type VoteChoice = 1 | 2 | 3;

async function ensureChain(
  currentChainId: number | undefined,
  target: SupportedChainId,
  switchChainAsync: ReturnType<typeof useSwitchChain>["switchChainAsync"]
) {
  if (currentChainId === target) return;
  await switchChainAsync({ chainId: target });
}

export function useCastVote() {
  const { chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync, data: hash, isPending, reset } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });

  async function castVote(targetChain: SupportedChainId, id: Hex, choice: VoteChoice) {
    await ensureChain(chainId, targetChain, switchChainAsync);
    return writeContractAsync({
      chainId: targetChain,
      address: DEPLOYMENTS[targetChain].governance,
      abi: governanceAbi,
      functionName: "castVote",
      args: [id, choice],
    });
  }

  return { castVote, hash, isPending, isConfirming: wait.isLoading, isSuccess: wait.isSuccess, reset };
}

export function useTally() {
  const { chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync, data: hash, isPending, reset } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });

  async function tally(targetChain: SupportedChainId, id: Hex) {
    await ensureChain(chainId, targetChain, switchChainAsync);
    return writeContractAsync({
      chainId: targetChain,
      address: DEPLOYMENTS[targetChain].governance,
      abi: governanceAbi,
      functionName: "tally",
      args: [id],
    });
  }

  return { tally, hash, isPending, isConfirming: wait.isLoading, isSuccess: wait.isSuccess, reset };
}

export function useCreateProposal() {
  const { chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync, data: hash, isPending, reset } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });

  async function createProposal(
    targetChain: SupportedChainId,
    title: string,
    description: string,
    startTime: bigint,
    endTime: bigint,
  ) {
    await ensureChain(chainId, targetChain, switchChainAsync);
    return writeContractAsync({
      chainId: targetChain,
      address: DEPLOYMENTS[targetChain].governance,
      abi: governanceAbi,
      functionName: "createProposal",
      args: [title, description, startTime, endTime],
    });
  }

  return { createProposal, hash, isPending, isConfirming: wait.isLoading, isSuccess: wait.isSuccess, reset };
}

export function useMirrorProposal() {
  const { chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync, data: hash, isPending, reset } = useWriteContract();
  const wait = useWaitForTransactionReceipt({ hash });

  async function mirrorProposal(
    targetChain: SupportedChainId,
    originalCreator: Address,
    title: string,
    description: string,
    startTime: bigint,
    endTime: bigint,
  ) {
    await ensureChain(chainId, targetChain, switchChainAsync);
    return writeContractAsync({
      chainId: targetChain,
      address: DEPLOYMENTS[targetChain].governance,
      abi: governanceAbi,
      functionName: "mirrorProposal",
      args: [originalCreator, title, description, startTime, endTime],
    });
  }

  return { mirrorProposal, hash, isPending, isConfirming: wait.isLoading, isSuccess: wait.isSuccess, reset };
}
