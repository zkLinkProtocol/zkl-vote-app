import { Link } from "react-router-dom";
import { CHAIN_IDS, type SupportedChainId } from "../config";
import { deriveState, STATE, type LiveTally, type MergedProposal } from "../types";
import { StatePill } from "./StatePill";
import { ChainBadge } from "./ChainBadge";
import { TallyBar } from "./TallyBar";
import { markdownPreview } from "../utils/markdown";
import { formatDuration } from "../utils/time";

function truncateAddr(addr: string) {
  return addr.slice(0, 6) + "…" + addr.slice(-4);
}

export function ProposalCard({
  proposal,
  tally,
  now,
}: {
  proposal: MergedProposal;
  tally: LiveTally;
  now: bigint;
}) {
  const ref = proposal.perChain[CHAIN_IDS[0]] ?? proposal.perChain[CHAIN_IDS[1] as SupportedChainId]!;
  const state = deriveState(ref, now);
  const presentChains = CHAIN_IDS.filter((c) => proposal.perChain[c]) as SupportedChainId[];
  const preview = markdownPreview(proposal.description);

  const startsIn = Number(proposal.startTime - now);
  const endsIn = Number(proposal.endTime - now);
  const tallyIn = Number(proposal.tallyAvailableAt - now);

  let timeTag: string;
  let timeSub: string;
  if (state === STATE.Pending) {
    timeTag = `Starts in ${formatDuration(startsIn)}`;
    timeSub = new Date(Number(proposal.startTime) * 1000).toLocaleString();
  } else if (state === STATE.Active) {
    timeTag = `Ends in ${formatDuration(endsIn)}`;
    timeSub = new Date(Number(proposal.endTime) * 1000).toLocaleString();
  } else if (state === STATE.Cooldown) {
    timeTag = tallyIn > 0 ? `Tally opens in ${formatDuration(tallyIn)}` : "Tally open — finalise";
    timeSub = new Date(Number(proposal.tallyAvailableAt) * 1000).toLocaleString();
  } else {
    timeTag = `Ended ${new Date(Number(proposal.endTime) * 1000).toLocaleDateString()}`;
    timeSub = new Date(Number(proposal.endTime) * 1000).toLocaleString();
  }

  const showTally = state !== STATE.Pending;

  return (
    <Link to={`/p/${proposal.id}`} className="card" style={{ display: "block" }}>
      <div className="spread" style={{ marginBottom: 10 }}>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <StatePill state={state} />
          {presentChains.map((c) => <ChainBadge key={c} chainId={c} />)}
        </div>
        <span className="muted small" title={timeSub}>{timeTag}</span>
      </div>
      <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 4, lineHeight: 1.3 }}>
        {proposal.title}
      </div>
      <div className="muted small" style={{ marginBottom: preview ? 10 : 12 }}>
        by <span className="mono">{truncateAddr(proposal.creator)}</span>
      </div>
      {preview && (
        <div className="muted" style={{ fontSize: 13.5, marginBottom: 14, lineHeight: 1.55 }}>
          {preview}
        </div>
      )}
      {showTally && <TallyBar tally={tally} />}
    </Link>
  );
}
