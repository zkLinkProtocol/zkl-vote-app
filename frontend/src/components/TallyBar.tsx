import { formatUnits } from "viem";
import type { LiveTally } from "../types";

function pct(part: bigint, total: bigint) {
  if (total === 0n) return 0;
  return Number((part * 10000n) / total) / 100;
}

function fmt(v: bigint) {
  const num = Number(formatUnits(v, 18));
  if (num === 0) return "0";
  if (num < 0.01) return num.toExponential(1);
  if (num < 1_000) return num.toLocaleString("en", { maximumFractionDigits: 2 });
  if (num < 1_000_000) return (num / 1_000).toFixed(1) + "k";
  return (num / 1_000_000).toFixed(2) + "M";
}

export function TallyBar({ tally, title }: { tally: LiveTally; title?: string }) {
  const total = tally.forVotes + tally.againstVotes + tally.abstainVotes;
  const pFor = pct(tally.forVotes, total);
  const pAgainst = pct(tally.againstVotes, total);
  const pAbstain = pct(tally.abstainVotes, total);

  return (
    <div>
      {title && <div className="spread" style={{ marginBottom: 8 }}>
        <strong>{title}</strong>
        <span className="muted small">{fmt(total)} ZKL · {Number(tally.totalVoters)} voters</span>
      </div>}
      <div className="bar-track">
        <div className="bar-seg bar-for" style={{ width: `${pFor}%` }} />
        <div className="bar-seg bar-against" style={{ width: `${pAgainst}%` }} />
        <div className="bar-seg bar-abstain" style={{ width: `${pAbstain}%` }} />
      </div>
      <div style={{ marginTop: 10 }}>
        <div className="tally-row">
          <span className="label"><span className="dot dot-for" /> For</span>
          <span>{fmt(tally.forVotes)} <span className="muted">({pFor.toFixed(1)}%)</span></span>
        </div>
        <div className="tally-row">
          <span className="label"><span className="dot dot-against" /> Against</span>
          <span>{fmt(tally.againstVotes)} <span className="muted">({pAgainst.toFixed(1)}%)</span></span>
        </div>
        <div className="tally-row">
          <span className="label"><span className="dot dot-abstain" /> Abstain</span>
          <span>{fmt(tally.abstainVotes)} <span className="muted">({pAbstain.toFixed(1)}%)</span></span>
        </div>
      </div>
    </div>
  );
}
