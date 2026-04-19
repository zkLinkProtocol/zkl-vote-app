import type { Address } from "viem";
import { defineChain } from "viem";
import { mainnet } from "viem/chains";

export const zklinkNova = defineChain({
  id: 810180,
  name: "zkLink Nova",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.zklink.io"] } },
  blockExplorers: {
    default: { name: "zkLink Explorer", url: "https://explorer.zklink.io" },
  },
});

export type SupportedChainId = typeof zklinkNova.id | typeof mainnet.id;

export interface ChainDeployment {
  chainId: SupportedChainId;
  label: string;
  shortLabel: string;
  governance: Address;
  zkl: Address;
  color: string;
  /// Block the Governance contract was created in. (Kept in the record for
  /// potential future log-based tooling; vote history is now queried directly
  /// from contract state, so it isn't needed for the main UI paths.)
  deployBlock: bigint;
  rpcUrl: string;
}

export const DEPLOYMENTS: Record<SupportedChainId, ChainDeployment> = {
  [zklinkNova.id]: {
    chainId: zklinkNova.id,
    label: "zkLink Nova",
    shortLabel: "Nova",
    governance: "0x35F0371F7dd862C2Ef8A3198fD09dcfB61E1FBeB",
    zkl: "0xC967dabf591B1f4B86CFc74996EAD065867aF19E",
    color: "#6366f1",
    deployBlock: 8233203n,
    rpcUrl: "https://rpc.zklink.io",
  },
  [mainnet.id]: {
    chainId: mainnet.id,
    label: "Ethereum",
    shortLabel: "ETH",
    governance: "0x91443f3352CAb8f20DC5114f6DD32798f2E1A39F",
    zkl: "0xfC385A1dF85660a7e041423DB512f779070FCede",
    color: "#627eea",
    deployBlock: 24915106n,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
  },
};

export const CHAINS = [zklinkNova, mainnet] as const;
export const CHAIN_IDS: SupportedChainId[] = [zklinkNova.id, mainnet.id];

/// Official launch cutoff. On-chain proposals whose `startTime` is strictly
/// earlier than this timestamp (Unix seconds) are hidden from the UI — used to
/// suppress test proposals created before go-live. `0` means show everything.
///
/// Set via env var `VITE_LAUNCH_AT` as an ISO-8601 string in `.env.local`:
///   VITE_LAUNCH_AT=2026-04-21T00:00:00Z
function parseLaunchAt(): number {
  const raw = import.meta.env.VITE_LAUNCH_AT as string | undefined;
  if (!raw) return 0;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : 0;
}
export const LAUNCH_AT_SECONDS = parseLaunchAt();
export const LAUNCH_AT = BigInt(LAUNCH_AT_SECONDS);

/// Predicate for whether an on-chain proposal should be shown in the UI.
export function isProposalVisible(startTime: bigint): boolean {
  return LAUNCH_AT_SECONDS === 0 || startTime >= LAUNCH_AT;
}
