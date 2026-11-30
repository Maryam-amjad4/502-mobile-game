import React, { useCallback, useEffect, useState } from "react";
import { router } from "expo-router";
import { View, Text, StyleSheet } from "react-native";
import { history } from "../src/history/firebase";
import { MatchRecord } from "../src/history/outbox";
import { Button, Label, Page, Panel, colors } from "../src/components/ui";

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

  const row = (r: MatchRecord, isPending: boolean) => {
    const humanWon = r.winner === "human";
    return (
      <Panel key={r.matchId} accent={isPending ? "gold" : undefined}>
        <View style={local.rowHeader}>
          <Label heading>{humanWon ? "You won" : "Bot won"}</Label>
          <View
            style={[
              local.pill,
              {
                backgroundColor: humanWon ? colors.tealDim : colors.coralDim,
                borderColor: humanWon ? colors.teal : colors.coral,
              },
            ]}
          >
            <Text
              style={[
                local.pillText,
                { color: humanWon ? colors.teal : colors.coral },
              ]}
            >
              {isPending ? "PENDING" : "SAVED"}
            </Text>
          </View>
        </View>
        <Label small muted>
          {new Date(r.completedAt).toLocaleString()}
        </Label>
        <View style={local.scoreLine}>
          <Text style={local.scoreText}>
            You <Text style={{ color: colors.teal }}>{r.humanScore}</Text> · Bot{" "}
            <Text style={{ color: colors.gold }}>{r.botScore}</Text> ·{" "}
            {r.roundCount} rounds
          </Text>
        </View>
      </Panel>
    );
  };

  return (
    <Page>
      <View style={local.topBar}>
        <Button
          label="Back"
          variant="secondary"
          compact
          onPress={() => router.back()}
        />
        <View style={{ flex: 1 }}>
          <Label heading>Match history</Label>
        </View>
      </View>

      <Panel>
        <Label small muted>
          Private to this installation’s anonymous account.
        </Label>
        <Label>{status}</Label>
        <Button
          label="Refresh / Retry pending"
          variant="secondary"
          onPress={() => void load()}
        />
      </Panel>

      {pending.length > 0 && (
        <>
          <Label heading>Not yet synced</Label>
          {pending.map((r) => row(r, true))}
        </>
      )}

      <Label heading>Saved in Firebase</Label>
      {rows.length === 0 ? (
        <Panel>
          <Label muted>No saved matches yet. Finish a match to see it here.</Label>
        </Panel>
      ) : (
        rows.map((r) => row(r, false))
      )}
    </Page>
  );
}

const local = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 4,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  scoreLine: {
    paddingTop: 2,
  },
  scoreText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
});
