import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMatch, version } from "../src/game/MatchProvider";
import { Action, Suit, suits } from "../src/game/engine";
import {
  Announce,
  Button,
  Card,
  DrawFeedback,
  Label,
  Motion,
  Page,
  Panel,
  colors,
  styles,
  suitNames,
  symbols,
} from "../src/components/ui";
export default function Game() {
  const {
    state: s,
    actions,
    dispatch,
    restart,
    error,
    saveStatus,
    retry,
    setActive,
  } = useMatch();
  const [selected, setSelected] = useState<Suit | null>(null);
  const [menu, setMenu] = useState(false);
  const token = version(s);
  const ended = s.phase === "round" || s.phase === "match";
  const confirm = useCallback(
    (kind: "leave" | "restart") => {
      const run = () => {
        if (kind === "restart") restart();
        else {
          setActive(false);
          router.replace("/");
        }
      };
      if (ended) {
        run();
        return;
      }
      Alert.alert(
        kind === "restart" ? "Restart match?" : "Leave match?",
        "This discards the current match. It will not enter completed history.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: kind === "restart" ? "Restart" : "Leave",
            style: "destructive",
            onPress: run,
          },
        ],
      );
    },
    [ended, restart, setActive],
  );
  useFocusEffect(
    useCallback(() => {
      setActive(true);
      return () => setActive(false);
    }, [setActive]),
  );
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      confirm("leave");
      return true;
    });
    return () => sub.remove();
  }, [confirm]);
  useEffect(() => setSelected(null), [s.revision, s.matchId]);
  const send = (a: Action) => {
    if (s.actor === "human" || a.type === "next") dispatch("human", a, token);
  };
  const top = s.discard.at(-1)!;
  const response = actions.find((a) =>
    ["draw", "take", "skip", "pass"].includes(a.type),
  );
  const actionLabel =
    response?.type === "take"
      ? `Draw ${s.pending!.amount}`
      : response?.type === "skip"
        ? "Accept skip"
        : response?.type === "pass"
          ? "Pass · no cards available"
          : "Draw 1";
  const prompt =
    s.actor === "bot"
      ? "Bot's turn"
      : s.phase === "suit"
        ? "Choose the next active suit"
        : s.pending?.kind === "two"
          ? `${s.pending.amount}-card penalty · Play any 2 or draw ${s.pending.amount}`
          : s.pending?.kind === "ace"
            ? "Ace penalty · Play any Ace or draw 5"
            : s.pending?.kind === "skip"
              ? "Play any 8 or skip this turn · No cards drawn"
              : "Your turn · Match suit or rank";
  if (ended)
    return (
      <Page>
        <Motion event={token} kind="result">
          <Announce
            focus
            text={`${s.result!.winner === "human" ? "You" : "Bot"} won the round`}
          />
        </Motion>
        <Label>
          {s.result!.reason === "seven" ? "7♥ ended the round" : "Hand emptied"}
        </Label>
        <Panel>
          <Label heading>Penalty scores</Label>
          <Label>
            You · +{s.result!.points.human} this round → {s.totals.human} total
          </Label>
          <Label>
            Bot · +{s.result!.points.bot} this round → {s.totals.bot} total
          </Label>
        </Panel>
        {s.phase === "match" ? (
          <>
            <Panel>
              <Announce
                focus
                text={`${s.result!.matchWinner === "human" ? "You win" : "Bot wins"} the match`}
              />
              <Label>{s.result!.resolution}</Label>
              {s.result!.winner !== s.result!.matchWinner && (
                <Label>The round winner reached 502 and lost the match.</Label>
              )}
              <Label>{saveStatus}</Label>
              <Button label="Retry history save" onPress={() => void retry()} />
            </Panel>
            <Button label="Play again" onPress={restart} tone="gold" />
            <Button label="History" onPress={() => router.push("/history")} />
          </>
        ) : (
          <>
            <Label>
              {s.result!.starter === "human" ? "You start" : "Bot starts"} next:
              fewer points this round. A tie uses the round winner (project
              fallback).
            </Label>
            <Button label="Next round" onPress={() => send({ type: "next" })} />
          </>
        )}
        <Button label="Home" onPress={() => confirm("leave")} />
      </Page>
    );
  return (
    <SafeAreaView style={styles.safe}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 4 }}>
        <View style={[styles.row, { justifyContent: "space-between" }]}>
          <Label heading>Round {s.round}</Label>
          <Button label="Menu" onPress={() => setMenu(true)} />
        </View>
        <View style={[styles.row, { justifyContent: "space-between" }]}>
          <Label>
            You {s.totals.human} · Bot {s.totals.bot}
          </Label>
          <Label>Lower wins · 502</Label>
        </View>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: 12,
          gap: 10,
          flexGrow: 1,
          justifyContent: "center",
        }}
      >
        <View style={[styles.row, { justifyContent: "center" }]}>
          <Text
            accessibilityElementsHidden
            style={{ fontSize: 24, color: colors.teal }}
          >
            ▧
          </Text>
          <Label>
            Bot · {s.hands.bot.length} cards ·{" "}
            {s.actor === "bot" ? "Bot's turn" : "Waiting"}
          </Label>
        </View>
        <View style={[styles.row, { justifyContent: "center" }]}>
          <Motion event={`${s.matchId}:${top}`}>
            <Card card={top} large />
          </Motion>
          <View style={{ gap: 8, alignItems: "center" }}>
            <Card back />
            <DrawFeedback
              event={token}
              active={s.message.includes("drew")}
              towardHuman={s.actor === "bot"}
            />
            <Label>{s.draw.length} in draw pile</Label>
          </View>
        </View>
        <Motion event={`${s.matchId}:${s.activeSuit}`} kind="status">
          <View style={{ alignItems: "center" }}>
            <Label>
              Active suit: {suitNames[s.activeSuit]} {symbols[s.activeSuit]}
            </Label>
            {top.slice(2) === "J" && s.phase !== "suit" && (
              <Label>
                {s.calledBy === "human" ? "You" : "Bot"} called{" "}
                {suitNames[s.activeSuit]}
              </Label>
            )}
          </View>
        </Motion>
      </ScrollView>
      <View style={{ paddingHorizontal: 12, gap: 6, paddingBottom: 8 }}>
        <View
          style={{
            backgroundColor: colors.surface,
            padding: 12,
            borderRadius: 16,
            gap: 4,
          }}
        >
          <Motion event={token} kind="status">
            <Announce
              text={prompt}
              announcement={`${prompt}. ${s.message}. ${s.phase === "suit" ? "Suit call pending" : `Active suit: ${suitNames[s.activeSuit]}`}${error ? `. ${error}` : ""}`}
            />
          </Motion>
          <Label>{s.message}</Label>
          {error !== "" && <Label>{error}</Label>}
          <Button
            label={
              response
                ? actionLabel
                : s.actor === "bot"
                  ? "Bot's turn"
                  : s.phase === "suit"
                    ? "Choose a suit"
                    : "Play a legal card · draw unavailable"
            }
            disabled={!response || s.actor !== "human"}
            onPress={() => response && send(response)}
            tone={s.pending ? "coral" : "teal"}
          />
        </View>
        <Label>Your hand · {s.hands.human.length} cards · Swipe for more</Label>
        <ScrollView
          horizontal
          contentContainerStyle={{
            gap: 10,
            paddingVertical: 4,
            paddingRight: 8,
          }}
          showsHorizontalScrollIndicator
        >
          <View style={{ flexDirection: "row", gap: 10 }}>
            {s.hands.human.map((card) => (
              <Card
                key={card}
                card={card}
                playable={actions.some(
                  (a) => a.type === "play" && a.card === card,
                )}
                onPress={() => send({ type: "play", card })}
              />
            ))}
          </View>
        </ScrollView>
      </View>
      <Modal
        visible={menu}
        transparent
        animationType="none"
        onRequestClose={() => setMenu(false)}
      >
        <View
          accessibilityViewIsModal
          style={{
            flex: 1,
            backgroundColor: "#10172BF2",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <Panel>
            <Label heading>Match menu</Label>
            <Button label="Continue playing" onPress={() => setMenu(false)} />
            <Button
              label="How to Play"
              onPress={() => {
                setMenu(false);
                router.push("/rules");
              }}
            />
            <Button
              label="Restart match"
              onPress={() => {
                setMenu(false);
                confirm("restart");
              }}
            />
            <Button
              label="Leave match"
              onPress={() => {
                setMenu(false);
                confirm("leave");
              }}
            />
          </Panel>
        </View>
      </Modal>
      <Modal
        visible={s.phase === "suit" && s.actor === "human"}
        transparent
        animationType="none"
        onRequestClose={() => {}}
      >
        <View
          accessibilityViewIsModal
          style={{
            flex: 1,
            backgroundColor: "#10172BF2",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <Panel>
            <Announce focus text="Choose a suit" />
            {suits.map((suit) => (
              <Pressable
                key={suit}
                accessibilityRole="radio"
                accessibilityState={{ selected: selected === suit }}
                onPress={() => setSelected(suit)}
                style={{
                  padding: 16,
                  minHeight: 52,
                  borderWidth: 2,
                  borderRadius: 12,
                  borderColor: selected === suit ? colors.teal : colors.card,
                }}
              >
                <Text style={styles.text}>
                  {selected === suit ? "✓ " : ""}
                  {suitNames[suit]} {symbols[suit]}
                </Text>
              </Pressable>
            ))}
            <Button
              label={selected ? `Call ${suitNames[selected]}` : "Select a suit"}
              disabled={!selected}
              onPress={() => selected && send({ type: "suit", suit: selected })}
            />
          </Panel>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
