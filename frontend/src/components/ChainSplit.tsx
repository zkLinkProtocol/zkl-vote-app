import { CHAIN_IDS, DEPLOYMENTS, type SupportedChainId } from "../config";
import type { LiveTally } from "../types";
import { ChainBadge } from "./ChainBadge";
import { TallyBar } from "./TallyBar";

export function ChainSplit({
  tallies,
}: {
  tallies: Partial<Record<SupportedChainId, LiveTally>>;
}) {
  return (
    <div className="chain-split">
      {CHAIN_IDS.map((cid) => {
        const t = tallies[cid];
        return (
          <div key={cid} className="card chain-split-card">
            <div className="row" style={{ gap: 8, marginBottom: 12 }}>
              <ChainBadge chainId={cid} />
              <span className="muted small">{DEPLOYMENTS[cid].label}</span>
            </div>
            {t ? (
              <TallyBar tally={t} />
            ) : (
              <div className="muted small">Not present on this chain.</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
