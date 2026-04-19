import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAccount, usePublicClient, useReadContracts } from "wagmi";
import { decodeEventLog, type Address } from "viem";
import { useCreateProposal } from "../hooks/useWriteGov";
import { CHAIN_IDS, DEPLOYMENTS, type SupportedChainId } from "../config";
import { governanceAbi } from "../abi/governance";

function dtToUnix(v: string): bigint {
  // `<input type="datetime-local">` returns "YYYY-MM-DDTHH:MM" in the user's local
  // timezone. `new Date(v)` interprets such strings as local time.
  return BigInt(Math.floor(new Date(v).getTime() / 1000));
}

function toLocalDateTimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}

function defaultStart() {
  return toLocalDateTimeInput(new Date(Date.now() + 5 * 60_000));
}
function defaultEnd() {
  return toLocalDateTimeInput(new Date(Date.now() + 7 * 24 * 3600_000));
}

export function CreatePage() {
  const { address, isConnected } = useAccount();
  const nav = useNavigate();

  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [start, setStart] = useState(defaultStart());
  const [end, setEnd] = useState(defaultEnd());
  const [primaryChain, setPrimaryChain] = useState<SupportedChainId>(CHAIN_IDS[0]);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [err, setErr] = useState("");

  const { createProposal } = useCreateProposal();
  const primaryClient = usePublicClient({ chainId: primaryChain });

  const ownerReads = useReadContracts({
    contracts: CHAIN_IDS.map((chainId) => ({
      chainId,
      address: DEPLOYMENTS[chainId].governance,
      abi: governanceAbi,
      functionName: "owner" as const,
    })),
    allowFailure: true,
  });

  const owners = useMemo<Partial<Record<SupportedChainId, Address>>>(() => {
    const out: Partial<Record<SupportedChainId, Address>> = {};
    ownerReads.data?.forEach((res, i) => {
      if (res.status === "success") out[CHAIN_IDS[i]] = res.result as Address;
    });
    return out;
  }, [ownerReads.data]);

  const primaryOwner = owners[primaryChain];
  const isPrimaryOwner = !!(address && primaryOwner && address.toLowerCase() === primaryOwner.toLowerCase());
  const canCreate = isPrimaryOwner;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isConnected || !address) return setErr("Connect wallet first.");
    if (!primaryClient) return setErr("RPC client unavailable.");

    const startTs = dtToUnix(start);
    const endTs = dtToUnix(end);
    const nowTs = BigInt(Math.floor(Date.now() / 1000));
    if (startTs < nowTs) return setErr("Start time must be in the future.");
    if (endTs <= startTs) return setErr("End time must be after start.");

    setErr("");
    setBusy(true);
    try {
      setStep(`Creating on ${DEPLOYMENTS[primaryChain].shortLabel}…`);
      const hash = await createProposal(primaryChain, title, desc, startTs, endTs);

      setStep("Waiting for confirmation…");
      const receipt = await primaryClient.waitForTransactionReceipt({ hash });

      let id: `0x${string}` | undefined;
      for (const log of receipt.logs) {
        try {
          const dec = decodeEventLog({ abi: governanceAbi, data: log.data, topics: log.topics });
          if (dec.eventName === "ProposalCreated") {
            id = (dec.args as { id: `0x${string}` }).id;
            break;
          }
        } catch { /* not our event */ }
      }
      if (!id) throw new Error("Could not read proposal id from receipt.");

      nav(`/p/${id}`);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      setStep("");
    }
  }

  const multiChain = CHAIN_IDS.length > 1;

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>New proposal</h2>
      <form onSubmit={onSubmit} className="card">
        <div className="field">
          <label>Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="Short, descriptive title"
            required
          />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            maxLength={20000}
            placeholder="Context, motivation, options…&#10;&#10;Markdown supported: **bold**, _italic_, # heading, - list, [link](url), `code`, tables, etc."
          />
          <span className="muted small">Supports Markdown (GFM). {desc.length}/20000</span>
        </div>
        <div className="grid-2">
          <div className="field">
            <label>Start</label>
            <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required />
          </div>
          <div className="field">
            <label>End</label>
            <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} required />
          </div>
        </div>
        {multiChain && (
          <div className="field">
            <label>Create on</label>
            <select value={primaryChain} onChange={(e) => setPrimaryChain(Number(e.target.value) as SupportedChainId)}>
              {CHAIN_IDS.map((cid) => (
                <option key={cid} value={cid}>{DEPLOYMENTS[cid].label}</option>
              ))}
            </select>
            <span className="muted small">
              Mirror to the other chain from the proposal detail page after it's created.
            </span>
          </div>
        )}
        {!multiChain && (
          <div className="info" style={{ marginBottom: 12 }}>
            Single-chain mode — proposals are created on {DEPLOYMENTS[primaryChain].label} only.
          </div>
        )}

        {isConnected && !isPrimaryOwner && primaryOwner && (
          <div className="warn" style={{ marginBottom: 12 }}>
            Only the owner of the {DEPLOYMENTS[primaryChain].label} Governance can create proposals.
            <div className="small mono" style={{ marginTop: 4 }}>Owner: {primaryOwner}</div>
          </div>
        )}
        {step && <div className="info" style={{ marginBottom: 12 }}>{step}</div>}
        {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

        <button className="btn btn-primary" type="submit" disabled={!isConnected || busy || !canCreate}>
          {busy ? "Submitting…" : "Create proposal"}
        </button>
        {!isConnected && <span className="muted small" style={{ marginLeft: 12 }}>Connect wallet to submit.</span>}
      </form>
    </div>
  );
}
