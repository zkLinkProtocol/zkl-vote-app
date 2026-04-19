import { useSnapshotHistory, type SnapshotProposal } from "../hooks/useSnapshotHistory";
import { markdownPreview } from "../utils/markdown";

const CHOICE_COLORS = ["#22c55e", "#ef4444", "#8b93a8", "#f59e0b", "#3b82f6", "#a855f7"];

export function fmtSnapshotNumber(n: number): string {
  if (n === 0) return "0";
  if (n < 1000) return n.toLocaleString("en", { maximumFractionDigits: 1 });
  if (n < 1_000_000) return (n / 1000).toFixed(1) + "k";
  return (n / 1_000_000).toFixed(2) + "M";
}

function ResultBars({ p }: { p: SnapshotProposal }) {
  const total = p.scoresTotal || 1;
  const winner = p.scores.reduce(
    (best, s, i) => (s > p.scores[best] ? i : best),
    0,
  );
  return (
    <div className="col" style={{ gap: 6, marginTop: 10 }}>
      {p.choices.map((label, i) => {
        const score = p.scores[i] ?? 0;
        const pct = (score / total) * 100;
        const isWinner = i === winner && p.scoresTotal > 0;
        return (
          <div key={i} style={{ fontSize: 13 }}>
            <div className="spread" style={{ marginBottom: 3 }}>
              <span style={{ fontWeight: isWinner ? 600 : 400 }}>
                {label}
                {isWinner && p.scoresTotal > 0 && (
                  <span className="muted" style={{ marginLeft: 6, fontSize: 11 }}>(winner)</span>
                )}
              </span>
              <span className="muted">
                {fmtSnapshotNumber(score)} ZKL · {pct.toFixed(1)}%
              </span>
            </div>
            <div className="bar-track" style={{ height: 6 }}>
              <div
                className="bar-seg"
                style={{
                  width: `${pct}%`,
                  background: CHOICE_COLORS[i % CHOICE_COLORS.length],
                  opacity: isWinner ? 1 : 0.7,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SnapshotHistoryBanner({ source }: { source: string }) {
  return (
    <div className="info" style={{ marginBottom: 16, lineHeight: 1.55 }}>
      <strong>Historical proposals</strong> below are from our previous off-chain space at{" "}
      <a href={source} target="_blank" rel="noreferrer noopener">
        snapshot.box/#/s:zklink.eth
      </a>
      . They predate this on-chain system; each row links back to Snapshot.
    </div>
  );
}

export function HistoricalCard({ p }: { p: SnapshotProposal }) {
  const preview = markdownPreview(p.body, 200);
  return (
    <a
      href={p.url}
      target="_blank"
      rel="noreferrer noopener"
      className="card"
      style={{ display: "block" }}
    >
      <div className="spread" style={{ marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <span className="pill" style={{
            borderColor: "#f59e0b",
            color: "#fde68a",
            background: "color-mix(in srgb, #f59e0b 18%, transparent)",
          }}>
            Historical · Snapshot
          </span>
          <span className="pill pill-tallied">{p.state}</span>
        </div>
        <span className="muted small">
          {new Date(p.endTime * 1000).toLocaleDateString()}
        </span>
      </div>
      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6, lineHeight: 1.3 }}>
        {p.title}
      </div>
      <div className="muted small" style={{ marginBottom: preview ? 10 : 6 }}>
        by <span className="mono">{p.author.slice(0, 6)}…{p.author.slice(-4)}</span>
        <span style={{ margin: "0 8px" }}>·</span>
        {p.votes.toLocaleString()} vote{p.votes === 1 ? "" : "s"}
        <span style={{ margin: "0 8px" }}>·</span>
        {fmtSnapshotNumber(p.scoresTotal)} ZKL total
      </div>
      {preview && (
        <div className="muted" style={{ fontSize: 13.5, marginBottom: 8, lineHeight: 1.55 }}>
          {preview}
        </div>
      )}
      <ResultBars p={p} />
      <div className="muted small" style={{ marginTop: 12, color: "var(--accent)" }}>
        View on Snapshot ↗
      </div>
    </a>
  );
}

export function SnapshotHistoryList() {
  const { data, loading, error } = useSnapshotHistory();
  if (loading) return <div className="muted">Loading Snapshot history…</div>;
  if (error) return <div className="error">Failed to load historical proposals: {error}</div>;
  if (!data) return null;
  return (
    <div>
      <SnapshotHistoryBanner source={data.source} />
      {data.proposals.map((p) => <HistoricalCard key={p.id} p={p} />)}
    </div>
  );
}
