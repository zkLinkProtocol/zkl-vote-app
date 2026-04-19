import { useVoteHistory } from "../hooks/useVoteHistory";
import { CHAINS, type SupportedChainId } from "../config";
import type { Hex } from "viem";
import { ChainBadge } from "./ChainBadge";

const CHOICE_LABEL = { 1: "For", 2: "Against", 3: "Abstain" } as const;
const CHOICE_CLASS = { 1: "dot-for", 2: "dot-against", 3: "dot-abstain" } as const;

function short(s: string, left = 6, right = 4) {
  return s.slice(0, left) + "…" + s.slice(-right);
}

function explorerUrl(chainId: SupportedChainId, kind: "address" | "block", value: string) {
  const chain = CHAINS.find((c) => c.id === chainId);
  const base = chain?.blockExplorers?.default?.url;
  return base ? `${base}/${kind}/${value}` : undefined;
}

export function VoteLogList({ proposalId }: { proposalId: Hex }) {
  const { entries, isLoading, error } = useVoteHistory(proposalId);
  const label = `${entries.length} vote${entries.length === 1 ? "" : "s"}`;

  return (
    <div className="card">
      <div className="spread" style={{ marginBottom: 12 }}>
        <strong>Vote history</strong>
        <span className="muted small">{isLoading ? "Loading…" : label}</span>
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{String(error)}</div>}

      {!isLoading && entries.length === 0 && (
        <div className="muted small">No votes have been cast yet.</div>
      )}

      {entries.length > 0 && (
        <div className="vote-logs">
          {entries.map((r) => {
            const voterUrl = explorerUrl(r.chainId, "address", r.voter);
            const blockUrl = explorerUrl(r.chainId, "block", r.blockNumber.toString());
            const when = new Date(Number(r.timestamp) * 1000).toLocaleString();
            return (
              <div
                key={`${r.chainId}-${r.blockNumber}-${r.voter}-${r.timestamp}`}
                className="vote-log-row"
              >
                <div className="vote-log-head">
                  <span className="row" style={{ gap: 6 }}>
                    <span className={`dot ${CHOICE_CLASS[r.choice]}`} />
                    <strong>{CHOICE_LABEL[r.choice]}</strong>
                  </span>
                  <ChainBadge chainId={r.chainId} />
                </div>
                <dl className="vote-log-fields">
                  <dt>Voter</dt>
                  <dd>
                    {voterUrl ? (
                      <a href={voterUrl} target="_blank" rel="noreferrer noopener" className="mono">
                        <span className="hide-narrow">{r.voter}</span>
                        <span className="show-narrow">{short(r.voter, 10, 6)}</span>
                        {" ↗"}
                      </a>
                    ) : (
                      <span className="mono">{r.voter}</span>
                    )}
                  </dd>
                  <dt>When</dt>
                  <dd>{when}</dd>
                  <dt>Block</dt>
                  <dd className="mono">
                    {blockUrl ? (
                      <a href={blockUrl} target="_blank" rel="noreferrer noopener">
                        {r.blockNumber.toString()} ↗
                      </a>
                    ) : (
                      r.blockNumber.toString()
                    )}
                  </dd>
                </dl>
              </div>
            );
          })}
          <div className="muted small" style={{ marginTop: 8 }}>
            Append-only history — a voter may appear multiple times if they changed their choice.
          </div>
        </div>
      )}
    </div>
  );
}
