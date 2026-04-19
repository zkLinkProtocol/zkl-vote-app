import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useProposals } from "../hooks/useProposals";
import { useFusedTallies } from "../hooks/useFusedTallies";
import { useSnapshotHistory, type SnapshotProposal } from "../hooks/useSnapshotHistory";
import { CHAIN_IDS, type SupportedChainId } from "../config";
import { deriveState, STATE, type MergedProposal } from "../types";
import { ProposalCard } from "../components/ProposalCard";
import { AboutPanel } from "../components/AboutPanel";
import { HistoricalCard, SnapshotHistoryBanner } from "../components/SnapshotHistoryList";
import { useTick } from "../utils/time";

type Filter = "all" | "active" | "ended" | "tallied" | "historical";
const TABS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "ended", label: "Ended" },
  { key: "tallied", label: "Tallied" },
  { key: "historical", label: "Historical" },
];

type Entry =
  | { kind: "onchain"; sortKey: number; data: MergedProposal }
  | { kind: "historical"; sortKey: number; data: SnapshotProposal };

export function ListPage() {
  const { proposals, isLoading, error } = useProposals();
  const fused = useFusedTallies(proposals);
  const { data: history } = useSnapshotHistory();
  const [tab, setTab] = useState<Filter>("all");

  useTick(30_000);
  const now = BigInt(Math.floor(Date.now() / 1000));

  const filteredOnchain = useMemo(() => {
    return proposals.filter((p) => {
      if (tab === "all") return true;
      if (tab === "historical") return false;
      const ref = p.perChain[CHAIN_IDS[0]] ?? p.perChain[CHAIN_IDS[1] as SupportedChainId];
      if (!ref) return false;
      const s = deriveState(ref, now);
      if (tab === "active") return s === STATE.Active || s === STATE.Pending;
      if (tab === "ended") return s === STATE.Cooldown;
      if (tab === "tallied") return s === STATE.Tallied;
      return true;
    });
  }, [proposals, tab, now]);

  const showHistorical = tab === "all" || tab === "historical";

  const entries = useMemo<Entry[]>(() => {
    const out: Entry[] = [];
    if (tab !== "historical") {
      for (const p of filteredOnchain) {
        out.push({ kind: "onchain", sortKey: Number(p.endTime), data: p });
      }
    }
    if (showHistorical && history) {
      for (const p of history.proposals) {
        out.push({ kind: "historical", sortKey: p.endTime, data: p });
      }
    }
    out.sort((a, b) => b.sortKey - a.sortKey);
    return out;
  }, [filteredOnchain, tab, showHistorical, history]);

  const totalCount = proposals.length + (history?.proposals.length ?? 0);

  return (
    <div className="two-col">
      <div>
        <div className="row" style={{ marginBottom: 16, gap: 6, flexWrap: "wrap" }}>
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`btn btn-sm ${tab === t.key ? "btn-primary" : ""}`}
            >
              {t.label}
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <span className="muted small">
            {totalCount} total · {proposals.length} on-chain · {history?.proposals.length ?? 0} historical
          </span>
        </div>

        {showHistorical && history && history.proposals.length > 0 && (
          <SnapshotHistoryBanner source={history.source} />
        )}

        {error && <div className="error">Failed to load: {String(error)}</div>}
        {isLoading && proposals.length === 0 && tab !== "historical" && (
          <div className="muted">Loading…</div>
        )}
        {!isLoading && entries.length === 0 && (
          <div className="card">
            <div className="muted">No proposals in this view.</div>
            {tab !== "historical" && (
              <Link to="/new" className="btn btn-primary btn-sm" style={{ marginTop: 12, display: "inline-block" }}>
                Create the first one
              </Link>
            )}
          </div>
        )}

        {entries.map((e) =>
          e.kind === "onchain" ? (
            <ProposalCard
              key={e.data.id}
              proposal={e.data}
              tally={fused.get(e.data.id) ?? { forVotes: 0n, againstVotes: 0n, abstainVotes: 0n, totalVoters: 0n }}
              now={now}
            />
          ) : (
            <HistoricalCard key={`h-${e.data.id}`} p={e.data} />
          )
        )}
      </div>
      <aside className="two-col-aside">
        <AboutPanel />
      </aside>
    </div>
  );
}
