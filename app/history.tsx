import React, { useCallback, useEffect, useState } from "react";
import { router } from "expo-router";
import { history } from "../src/history/firebase";
import { MatchRecord } from "../src/history/outbox";
import { Button, Label, Page, Panel } from "../src/components/ui";
export default function History() {
  const [rows, setRows] = useState<MatchRecord[]>([]),
    [pending, setPending] = useState<MatchRecord[]>([]),
    [status, setStatus] = useState("Loading history…");
  const load = useCallback(async () => {
    setStatus("Loading history…");
    const timer = setTimeout(
      () =>
        setStatus(
          "Still pending · server history not confirmed. You can return to play.",
        ),
      8000,
    );
    try {
      setPending(await history.pending().catch(() => []));
      await history.retryAll();
      const records = await history.listMatches();
      setRows(records);
      setPending(
        (await history.pending()).filter(
          (p) => !records.some((r) => r.matchId === p.matchId),
        ),
      );
      setStatus(
        records.length
          ? "Loaded from Firebase"
          : "No completed matches saved yet.",
      );
    } catch (e) {
      setStatus(
        `History unavailable · ${e instanceof Error ? e.message : "Please retry"}`,
      );
      setPending(await history.pending().catch(() => []));
    } finally {
      clearTimeout(timer);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const row = (r: MatchRecord) => (
    <Panel key={r.matchId}>
      <Label heading>{r.winner === "human" ? "You won" : "Bot won"}</Label>
      <Label>{new Date(r.completedAt).toLocaleString()}</Label>
      <Label>
        You {r.humanScore} · Bot {r.botScore} · {r.roundCount} rounds
      </Label>
    </Panel>
  );
  return (
    <Page>
      <Label heading>Match history</Label>
      <Button label="Back" onPress={() => router.back()} />
      <Label>Private to this installation’s anonymous account.</Label>
      <Label>{status}</Label>
      <Button label="Refresh / Retry pending" onPress={() => void load()} />
      {pending.length > 0 && (
        <>
          <Label heading>Not yet synced</Label>
          {pending.map(row)}
        </>
      )}
      <Label heading>Saved in Firebase</Label>
      {rows.map(row)}
    </Page>
  );
}
