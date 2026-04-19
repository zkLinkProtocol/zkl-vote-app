import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAccount, useReadContracts } from "wagmi";
import type { Address, Hex } from "viem";
import { useProposal } from "../hooks/useProposal";
import { useLiveTallies, sumTallies } from "../hooks/useLiveTallies";
import { useCastVote, useTally, useMirrorProposal } from "../hooks/useWriteGov";
import { CHAIN_IDS, DEPLOYMENTS, type SupportedChainId } from "../config";
import { governanceAbi } from "../abi/governance";
import { deriveState, STATE, CHOICE } from "../types";
import { StatePill } from "../components/StatePill";
import { ChainBadge } from "../components/ChainBadge";
import { TallyBar } from "../components/TallyBar";
import { ChainSplit } from "../components/ChainSplit";
import { Markdown } from "../components/Markdown";
import { VoteLogList } from "../components/VoteLogList";

function isValidId(id: string | undefined): id is Hex {
  return !!id && /^0x[0-9a-fA-F]{64}$/.test(id);
}

export function DetailPage() {
  const { id } = useParams();
  const validId = isValidId(id) ? id : undefined;
  const { proposal, isLoading, refetch } = useProposal(validId);
  const { tallies, refetch: refetchTallies } = useLiveTallies(proposal);
  const { address } = useAccount();

  const fused = useMemo(() => sumTallies(tallies), [tallies]);
  const now = BigInt(Math.floor(Date.now() / 1000));

  const voterChoiceReads = useReadContracts({
    contracts: proposal && address
      ? CHAIN_IDS.filter((c) => proposal.perChain[c as SupportedChainId]).map((chainId) => ({
          chainId,
          address: DEPLOYMENTS[chainId].governance,
          abi: governanceAbi,
          functionName: "voterChoice" as const,
          args: [validId!, address] as const,
        }))
      : [],
    allowFailure: true,
    query: { enabled: !!(proposal && address && validId), refetchInterval: 8_000 },
  });

  const myChoiceByChain = useMemo<Partial<Record<SupportedChainId, number>>>(() => {
    if (!proposal || !address || !voterChoiceReads.data) return {};
    const present = CHAIN_IDS.filter((c) => proposal.perChain[c as SupportedChainId]);
    const out: Partial<Record<SupportedChainId, number>> = {};
    voterChoiceReads.data.forEach((res, i) => {
      if (res.status === "success") out[present[i] as SupportedChainId] = Number(res.result);
    });
    return out;
  }, [proposal, address, voterChoiceReads.data]);

  const ownerReads = useReadContracts({
    contracts: CHAIN_IDS.map((chainId) => ({
      chainId,
      address: DEPLOYMENTS[chainId].governance,
      abi: governanceAbi,
      functionName: "owner" as const,
    })),
    allowFailure: true,
    query: { staleTime: 60_000 },
  });

  const ownerByChain = useMemo<Partial<Record<SupportedChainId, string>>>(() => {
    const out: Partial<Record<SupportedChainId, string>> = {};
    ownerReads.data?.forEach((res, i) => {
      if (res.status === "success") {
        out[CHAIN_IDS[i]] = (res.result as Address).toLowerCase();
      }
    });
    return out;
  }, [ownerReads.data]);

  const isOwnerOf = (cid: SupportedChainId) =>
    !!(address && ownerByChain[cid] && address.toLowerCase() === ownerByChain[cid]);

  const castVote = useCastVote();
  const tally = useTally();
  const mirror = useMirrorProposal();
  const [busyFor, setBusyFor] = useState<string>("");
  const [err, setErr] = useState<string>("");

  if (!validId) return <div className="error">Invalid proposal id.</div>;
  if (isLoading && !proposal) return <div className="muted">Loading…</div>;
  if (!proposal) return <div className="muted">Proposal not found on any chain.</div>;

  const ref = proposal.perChain[CHAIN_IDS[0]] ?? proposal.perChain[CHAIN_IDS[1]]!;
  const state = deriveState(ref, now);
  const presentChains = CHAIN_IDS.filter((c) => proposal.perChain[c as SupportedChainId]) as SupportedChainId[];
  const missingChains = CHAIN_IDS.filter((c) => !proposal.perChain[c as SupportedChainId]) as SupportedChainId[];

  async function handleVote(chainId: SupportedChainId, choice: 1 | 2 | 3) {
    setErr("");
    setBusyFor(`vote-${chainId}`);
    try {
      await castVote.castVote(chainId, validId!, choice);
      await Promise.all([refetch(), refetchTallies(), voterChoiceReads.refetch()]);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyFor("");
    }
  }

  async function handleTally(chainId: SupportedChainId) {
    setErr("");
    setBusyFor(`tally-${chainId}`);
    try {
      await tally.tally(chainId, validId!);
      await refetch();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyFor("");
    }
  }

  async function handleMirror(chainId: SupportedChainId) {
    setErr("");
    setBusyFor(`mirror-${chainId}`);
    try {
      await mirror.mirrorProposal(
        chainId,
        proposal!.creator,
        proposal!.title,
        proposal!.description,
        proposal!.startTime,
        proposal!.endTime,
      );
      await refetch();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusyFor("");
    }
  }

  return (
    <div>
      <Link to="/" className="muted small">← All proposals</Link>

      <div className="two-col" style={{ marginTop: 12 }}>
        <div>
          <div className="card">
            <div className="row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              <StatePill state={state} />
              {presentChains.map((c) => <ChainBadge key={c} chainId={c} />)}
            </div>
            <div className="muted small" style={{ marginBottom: 12, wordBreak: "break-word" }}>
              {new Date(Number(proposal.startTime) * 1000).toLocaleString()} →{" "}
              {new Date(Number(proposal.endTime) * 1000).toLocaleString()}
            </div>
            <h2 style={{ margin: "0 0 8px", wordBreak: "break-word" }}>{proposal.title}</h2>
            <div className="muted small" style={{ marginBottom: 16, wordBreak: "break-all" }}>
              Proposed by <span className="mono">{proposal.creator}</span>
            </div>
            <Markdown>{proposal.description}</Markdown>
            <div className="muted small" style={{ marginTop: 16, wordBreak: "break-all" }}>
              ID <span className="mono">{proposal.id}</span>
            </div>
          </div>

          <VoteLogList proposalId={validId} />
        </div>

        <aside className="two-col-aside">
          {state === STATE.Cooldown && (
            <div className="warn">
              <strong>Cooldown.</strong> Voting is closed. Tally opens at{" "}
              {new Date(Number(proposal.tallyAvailableAt) * 1000).toLocaleString()}.
              Transfers during cooldown reduce the transferring voter's weight to 0 at tally time.
            </div>
          )}

          <div className="card">
            <div className="spread" style={{ marginBottom: 12 }}>
              <strong>Fused results</strong>
              <span className="muted small">
                {state === STATE.Tallied ? "Final" : "Live preview"}
              </span>
            </div>
            <TallyBar tally={fused} />
          </div>

          {CHAIN_IDS.length > 1 && (
            <div>
              <div className="muted small" style={{ marginBottom: 8 }}>Per-chain breakdown</div>
              <ChainSplit tallies={tallies} />
            </div>
          )}

          {address && state === STATE.Active && (
            <div className="card">
              <strong>Cast your vote</strong>
              <div className="muted small" style={{ marginTop: 4, marginBottom: 12 }}>
                Your ZKL balance at tally time is what counts. You may change your choice at any time before voting ends.
              </div>
              {presentChains.map((cid) => {
                const myChoice = myChoiceByChain[cid] ?? 0;
                const busyVote = busyFor === `vote-${cid}`;
                const cls = (c: number) =>
                  myChoice === c
                    ? c === CHOICE.For ? "choice-selected-for"
                    : c === CHOICE.Against ? "choice-selected-against"
                    : "choice-selected-abstain"
                    : "";
                return (
                  <div key={cid} style={{ marginTop: 12 }}>
                    <div className="spread" style={{ marginBottom: 8 }}>
                      <ChainBadge chainId={cid} />
                      <span className="muted small">
                        {myChoice ? `Your choice: ${["", "For", "Against", "Abstain"][myChoice]}` : "Not voted"}
                      </span>
                    </div>
                    <div className="choice-buttons">
                      <button className={`btn ${cls(CHOICE.For)}`} disabled={busyVote} onClick={() => handleVote(cid, 1)}>
                        For
                      </button>
                      <button className={`btn ${cls(CHOICE.Against)}`} disabled={busyVote} onClick={() => handleVote(cid, 2)}>
                        Against
                      </button>
                      <button className={`btn ${cls(CHOICE.Abstain)}`} disabled={busyVote} onClick={() => handleVote(cid, 3)}>
                        Abstain
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!address && state === STATE.Active && (
            <div className="info">Connect a wallet to vote.</div>
          )}

          {address && missingChains.filter(isOwnerOf).length > 0 && (state === STATE.Pending || state === STATE.Active) && (
            <div className="card">
              <strong>Mirror to other chain{missingChains.filter(isOwnerOf).length > 1 ? "s" : ""}</strong>
              <div className="muted small" style={{ marginTop: 4, marginBottom: 12 }}>
                Copy this proposal to the chain below so ZKL holders there can also vote.
                Only possible before voting ends — mirrors created after <code>endTime</code> would
                receive zero votes on the new chain.
              </div>
              <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
                {missingChains.filter(isOwnerOf).map((cid) => (
                  <button
                    key={cid}
                    className="btn"
                    disabled={busyFor === `mirror-${cid}`}
                    onClick={() => handleMirror(cid)}
                  >
                    {busyFor === `mirror-${cid}` ? "Mirroring…" : `Mirror to ${DEPLOYMENTS[cid].label}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {address && state === STATE.Cooldown && (
            <div className="card">
              <strong>Finalize tally</strong>
              <div className="muted small" style={{ marginTop: 4, marginBottom: 12 }}>
                {now >= proposal.tallyAvailableAt
                  ? "Cooldown has passed. Anyone can finalise the tally on each chain."
                  : `Tally opens in ${Math.ceil(Number(proposal.tallyAvailableAt - now) / 60)} min.`}
              </div>
              <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
                {presentChains.map((cid) => {
                  const p = proposal.perChain[cid]!;
                  if (p.tallied) return (
                    <div key={cid} className="muted small">
                      <ChainBadge chainId={cid} /> already tallied
                    </div>
                  );
                  const ready = now >= proposal.tallyAvailableAt;
                  return (
                    <button
                      key={cid}
                      className="btn"
                      disabled={!ready || busyFor === `tally-${cid}`}
                      onClick={() => handleTally(cid)}
                    >
                      {busyFor === `tally-${cid}` ? "Finalising…" : `Tally on ${DEPLOYMENTS[cid].shortLabel}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {err && <div className="error">{err}</div>}
        </aside>
      </div>
    </div>
  );
}
