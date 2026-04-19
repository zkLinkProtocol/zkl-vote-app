import { useEffect, useState } from "react";

export interface SnapshotProposal {
  id: string;
  title: string;
  body: string;
  choices: string[];
  scores: number[];
  scoresTotal: number;
  votes: number;
  state: string;
  author: string;
  type: string;
  startTime: number;
  endTime: number;
  snapshotBlock: string;
  created: number;
  url: string;
}

export interface SnapshotHistory {
  source: string;
  space: string;
  spaceName: string;
  fetchedAt: string;
  proposals: SnapshotProposal[];
}

let cached: SnapshotHistory | null = null;

export function useSnapshotHistory() {
  const [data, setData] = useState<SnapshotHistory | null>(cached);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    if (cached) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/snapshot-history.json");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as SnapshotHistory;
        cached = json;
        if (!cancelled) setData(json);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return { data, loading, error };
}
