import { useMemo, useState } from "react";
import { useReadContracts } from "wagmi";
import type { Address } from "viem";
import { governanceAbi } from "../abi/governance";
import { CHAIN_IDS, CHAINS, DEPLOYMENTS, LAUNCH_AT_SECONDS, type SupportedChainId } from "../config";

function explorerAddressUrl(chainId: SupportedChainId, addr: string): string | undefined {
  const chain = CHAINS.find((c) => c.id === chainId);
  const base = chain?.blockExplorers?.default?.url;
  return base ? `${base}/address/${addr}` : undefined;
}

function short(addr: string) {
  return addr.slice(0, 6) + "…" + addr.slice(-4);
}

function AddressLine({
  label,
  chainId,
  address,
}: { label: string; chainId: SupportedChainId; address: Address }) {
  const url = explorerAddressUrl(chainId, address);
  const body = (
    <span className="row" style={{ gap: 6 }}>
      <span className="mono" title={address}>{short(address)}</span>
      {url && <span className="small">↗</span>}
    </span>
  );
  return (
    <div className="row" style={{ justifyContent: "space-between", padding: "4px 0", fontSize: 13 }}>
      <span className="muted">{label}</span>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          onClick={(e) => e.stopPropagation()}
          style={{ textDecoration: "none" }}
        >
          {body}
        </a>
      ) : body}
    </div>
  );
}

export function AboutPanel() {
  const [open, setOpen] = useState(true);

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

  const owners = useMemo<Partial<Record<SupportedChainId, Address>>>(() => {
    const out: Partial<Record<SupportedChainId, Address>> = {};
    ownerReads.data?.forEach((res, i) => {
      if (res.status === "success") out[CHAIN_IDS[i]] = res.result as Address;
    });
    return out;
  }, [ownerReads.data]);

  return (
    <div className="card" style={{ background: "var(--panel-2)" }}>
      <button
        type="button"
        className="spread"
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%", background: "none", border: "none", padding: 0,
          color: "var(--text)", cursor: "pointer",
        }}
      >
        <div className="row" style={{ gap: 10 }}>
          <strong style={{ fontSize: 15 }}>About ZKL Governance</strong>
          <span className="muted small">Rules · contracts · scope</span>
        </div>
        <span className="muted small">{open ? "▾" : "▸"}</span>
      </button>

      {open && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 13.5, lineHeight: 1.65, marginBottom: 14 }}>
            Snapshot-style voting anchored entirely on-chain, with <strong>no off-chain backend</strong>.
          </div>

          <div className="col" style={{ gap: 10, fontSize: 13.5, lineHeight: 1.55 }}>
            <div><strong>Who can propose</strong> — only the Governance <em>owner</em> (a single address / multisig) can create or mirror proposals. Anyone can read, vote, or finalise.</div>
            <div><strong>Who can vote</strong> — any address holding ZKL on a deployed chain. Choice is one of <em>For / Against / Abstain</em>, and you may change your choice any time before voting closes.</div>
            <div><strong>How votes are weighted</strong> — your weight equals your ZKL balance <em>at the moment of tally</em>, not at the moment you cast your vote. <strong>If you transfer ZKL away before tally, your vote weight drops to zero.</strong> This is the "must hold to end" rule.</div>
            <div><strong>Cooldown</strong> — after voting ends there is a <strong>1-hour cooldown</strong> during which neither voting nor tallying is possible. This is the quiet window before any observer can finalise the result.</div>
            <div><strong>Tally</strong> — once cooldown ends, anyone can call <code>tally()</code> on each chain. The first call freezes the final numbers for that chain; results are then immutable.</div>
            <div><strong>Scope</strong> — proposals are text-only. This system publishes community sentiment; it does <em>not</em> execute anything on-chain.</div>
            <div><strong>Cross-chain fusion</strong> — ZKL exists on both zkLink Nova and Ethereum. Each chain tallies independently; the UI displays fused totals as the community-wide signal and a per-chain split below. A single address voting on both chains has each chain's balance counted separately — this is a feature, since ZKL on the two chains is economically distinct.</div>
          </div>

          <div style={{ marginTop: 18 }}>
            <div className="muted small" style={{ marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              Contracts
            </div>
            {CHAIN_IDS.map((cid) => {
              const d = DEPLOYMENTS[cid];
              return (
                <div key={cid} style={{ marginBottom: 12 }}>
                  <div className="row" style={{ gap: 8, marginBottom: 4 }}>
                    <span className="chain-dot" style={{ background: d.color }} />
                    <strong style={{ fontSize: 13.5 }}>{d.label}</strong>
                  </div>
                  <AddressLine label="Governance" chainId={cid} address={d.governance} />
                  <AddressLine label="ZKL token" chainId={cid} address={d.zkl} />
                  {owners[cid] && (
                    <AddressLine label="Owner" chainId={cid} address={owners[cid]!} />
                  )}
                </div>
              );
            })}
          </div>

          {LAUNCH_AT_SECONDS > 0 && (
            <div className="muted small" style={{ marginTop: 14 }}>
              <strong>Official launch</strong>:{" "}
              {new Date(LAUNCH_AT_SECONDS * 1000).toLocaleString()}.
              {Date.now() / 1000 < LAUNCH_AT_SECONDS && " Proposals created before this date are hidden."}
            </div>
          )}
          <div className="muted small" style={{ marginTop: 10 }}>
            Version: <span className="mono">v1.0.0</span> · Solidity 0.8.28 · Governance.sol is fully permissionless for voting and tally.
          </div>
        </div>
      )}
    </div>
  );
}
