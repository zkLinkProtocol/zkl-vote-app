import { DEPLOYMENTS, type SupportedChainId } from "../config";

export function ChainBadge({ chainId }: { chainId: SupportedChainId }) {
  const c = DEPLOYMENTS[chainId];
  return (
    <span className="chain-badge">
      <span className="chain-dot" style={{ background: c.color }} />
      {c.shortLabel}
    </span>
  );
}
