import { STATE, type ProposalState } from "../types";

const MAP: Record<ProposalState, { label: string; cls: string }> = {
  [STATE.Pending]: { label: "Pending", cls: "pill pill-pending" },
  [STATE.Active]: { label: "Active", cls: "pill pill-active" },
  [STATE.Cooldown]: { label: "Cooldown", cls: "pill pill-cooldown" },
  [STATE.Tallied]: { label: "Tallied", cls: "pill pill-tallied" },
};

export function StatePill({ state }: { state: ProposalState }) {
  const m = MAP[state];
  return <span className={m.cls}>{m.label}</span>;
}
