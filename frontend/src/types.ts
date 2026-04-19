import type { Address, Hex } from "viem";
import type { SupportedChainId } from "./config";

export type Choice = 0 | 1 | 2 | 3; // None, For, Against, Abstain
export const CHOICE = {
  None: 0,
  For: 1,
  Against: 2,
  Abstain: 3,
} as const;

export type ProposalState = 0 | 1 | 2 | 3; // Pending, Active, Cooldown, Tallied
export const STATE = {
  Pending: 0,
  Active: 1,
  Cooldown: 2,
  Tallied: 3,
} as const;

export interface Proposal {
  id: Hex;
  creator: Address;
  title: string;
  description: string;
  startTime: bigint;
  endTime: bigint;
  tallyAvailableAt: bigint;
  tallied: boolean;
  finalFor: bigint;
  finalAgainst: bigint;
  finalAbstain: bigint;
}

export interface ProposalOnChain {
  chainId: SupportedChainId;
  proposal: Proposal;
}

/// A proposal as seen across both chains. At least one of `nova`/`eth` is set.
export interface MergedProposal {
  id: Hex;
  title: string;
  description: string;
  creator: Address;
  startTime: bigint;
  endTime: bigint;
  tallyAvailableAt: bigint;
  perChain: Partial<Record<SupportedChainId, Proposal>>;
}

export interface LiveTally {
  forVotes: bigint;
  againstVotes: bigint;
  abstainVotes: bigint;
  totalVoters: bigint;
}

export function deriveState(p: Proposal, nowSeconds: bigint): ProposalState {
  if (p.tallied) return STATE.Tallied;
  if (nowSeconds < p.startTime) return STATE.Pending;
  if (nowSeconds < p.endTime) return STATE.Active;
  return STATE.Cooldown;
}
