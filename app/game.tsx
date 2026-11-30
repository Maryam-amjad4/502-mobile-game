import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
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

  const isRedSuit = s.activeSuit === "H" || s.activeSuit === "D";

  if (ended) {
    const roundHumanWon = s.result!.winner === "human";
    const matchHumanWon = s.result!.matchWinner === "human";
    return (
      <Page>
        <Motion event={token} kind="result">
          <View style={local.resultHero}>
            <View
              style={[
                local.resultBadge,
                {
                  borderColor:
                    s.phase === "match"
                      ? matchHumanWon
                        ? colors.gold
                        : colors.coral
                      : roundHumanWon
                        ? colors.teal
                        : colors.coral,
                },
              ]}
            >
              <Text
                style={[
                  local.resultBadgeText,
                  {
                    color:
                      s.phase === "match"
                        ? matchHumanWon
                          ? colors.gold
                          : colors.coral
                        : roundHumanWon
                          ? colors.teal
                          : colors.coral,
                  },
                ]}
              >
                {s.phase === "match"
                  ? "★ MATCH COMPLETE"
                  : `ROUND ${s.round} COMPLETE`}
              </Text>
            </View>
            <Announce
              focus
              text={`${roundHumanWon ? "You" : "Bot"} won the round`}
            />
            <Label muted>
              {s.result!.reason === "seven"
                ? "7♥ ended the round"
                : "Hand emptied"}
            </Label>
          </View>
        </Motion>

        <Panel>
          <Label heading>Penalty scores</Label>
          <View style={local.scoreTableRow}>
            <Text style={local.scorePlayer}>You</Text>
            <Text style={local.scoreDetail}>
              You · +{s.result!.points.human} this round → {s.totals.human}{" "}
              total
            </Text>
          </View>
          <View style={local.scoreDivider} />
          <View style={local.scoreTableRow}>
            <Text style={local.scorePlayer}>Bot</Text>
            <Text style={local.scoreDetail}>
              Bot · +{s.result!.points.bot} this round → {s.totals.bot} total
            </Text>
          </View>
        </Panel>

        {s.phase === "match" ? (
          <>
            <Panel accent={matchHumanWon ? "gold" : "coral"}>
              <Announce
                focus
                text={`${matchHumanWon ? "You win" : "Bot wins"} the match`}
              />
              <Label muted>{s.result!.resolution}</Label>
              {s.result!.winner !== s.result!.matchWinner && (
                <Label small>
                  The round winner reached 502 and lost the match.
                </Label>
              )}
              <View style={local.saveBox}>
                <Label small muted>
                  {saveStatus}
                </Label>
              </View>
              <Button
                label="Retry history save"
                variant="secondary"
                compact
                onPress={() => void retry()}
              />
            </Panel>
            <Button label="Play again" onPress={restart} tone="gold" />
            <View style={local.resultActionsRow}>
              <View style={{ flex: 1 }}>
                <Button
                  label="History"
                  variant="secondary"
                  onPress={() => router.push("/history")}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label="Home"
                  variant="secondary"
                  onPress={() => confirm("leave")}
                />
              </View>
            </View>
          </>
        ) : (
          <>
            <Panel accent="teal">
              <Label small muted>
                {s.result!.starter === "human" ? "You start" : "Bot starts"}{" "}
                next: fewer points this round. A tie uses the round winner
                (project fallback).
              </Label>
            </Panel>
            <Button label="Next round" onPress={() => send({ type: "next" })} />
            <Button
              label="Home"
              variant="secondary"
              onPress={() => confirm("leave")}
            />
          </>
        )}
      </Page>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={local.hud}>
        <View style={local.hudTop}>
          <Label heading>Round {s.round}</Label>
          <Button
            label="Menu"
            variant="secondary"
            compact
            onPress={() => setMenu(true)}
          />
        </View>
        <View style={local.scoreBar}>
          <Text style={local.scoreBarText}>
            You {s.totals.human} · Bot {s.totals.bot}
          </Text>
          <Text style={local.scoreBarHint}>Lower wins · 502</Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={local.arenaScroll}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            local.botPill,
            s.actor === "bot" && {
              borderColor: colors.gold,
              backgroundColor: colors.surfaceElevated,
            },
          ]}
        >
          <View style={local.miniStack}>
            <View style={{ transform: [{ rotate: "-8deg" }] }}>
              <Card back mini />
            </View>
            <View
              style={{
                marginLeft: -18,
                transform: [{ rotate: "6deg" }],
              }}
            >
              <Card back mini />
            </View>
          </View>
          <Text
            style={[
              local.botText,
              s.actor === "bot" && { color: colors.gold },
            ]}
          >
            Bot · {s.hands.bot.length} cards ·{" "}
            {s.actor === "bot" ? "Bot's turn" : "Waiting"}
          </Text>
        </View>

        <View style={local.tableMat}>
          <View style={local.pilesRow}>
            <View style={local.pileCol}>
              <Text style={local.pileTag}>DISCARD</Text>
              <Motion event={`${s.matchId}:${top}`}>
                <Card card={top} large />
              </Motion>
            </View>

            <View style={local.pileCol}>
              <Text style={local.pileTag}>DRAW PILE</Text>
              <View style={{ alignItems: "center" }}>
                <Card back />
                <DrawFeedback
                  event={token}
                  active={s.message.includes("drew")}
                  towardHuman={s.actor === "bot"}
                />
              </View>
              <Text style={local.drawCount}>{s.draw.length} in draw pile</Text>
            </View>
          </View>

          <Motion event={`${s.matchId}:${s.activeSuit}`} kind="status">
            <View style={local.suitPill}>
              <View
                style={[
                  local.suitDot,
                  { backgroundColor: isRedSuit ? colors.coral : colors.teal },
                ]}
              />
              <Text style={local.suitPillText}>
                Active suit: {suitNames[s.activeSuit]} {symbols[s.activeSuit]}
              </Text>
            </View>
            {top.slice(2) === "J" && s.phase !== "suit" && (
              <Text style={local.calledByText}>
                {s.calledBy === "human" ? "You" : "Bot"} called{" "}
                {suitNames[s.activeSuit]}
              </Text>
            )}
          </Motion>
        </View>
      </ScrollView>

      <View style={local.bottomDock}>
        <View
          style={[
            local.statusCard,
            {
              borderLeftColor: s.pending
                ? colors.coral
                : s.actor === "bot"
                  ? colors.gold
                  : colors.teal,
            },
          ]}
        >
          <Motion event={token} kind="status">
            <Announce
              text={prompt}
              announcement={`${prompt}. ${s.message}. ${s.phase === "suit" ? "Suit call pending" : `Active suit: ${suitNames[s.activeSuit]}`}${error ? `. ${error}` : ""}`}
            />
          </Motion>
          <Label small muted>
            {s.message}
          </Label>
          {error !== "" && (
            <View style={local.errorBox}>
              <Text style={local.errorText}>{error}</Text>
            </View>
          )}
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
            compact
          />
        </View>

        <Text style={local.handLabel}>
          Your hand · {s.hands.human.length} cards · Swipe for more
        </Text>
        <ScrollView
          horizontal
          contentContainerStyle={{
            gap: 10,
            paddingTop: 6,
            paddingBottom: 4,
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
                dimmed={s.actor === "human" && s.phase === "turn"}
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
        <View accessibilityViewIsModal style={local.modalBackdrop}>
          <Panel>
            <Label heading>Match menu</Label>
            <Button label="Continue playing" onPress={() => setMenu(false)} />
            <Button
              label="How to Play"
              variant="secondary"
              onPress={() => {
                setMenu(false);
                router.push("/rules");
              }}
            />
            <Button
              label="Restart match"
              tone="gold"
              onPress={() => {
                setMenu(false);
                confirm("restart");
              }}
            />
            <Button
              label="Leave match"
              tone="coral"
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
        <View accessibilityViewIsModal style={local.modalBackdrop}>
          <Panel accent="teal">
            <Announce focus text="Choose a suit" />
            <Label small muted>
              Select the active suit the Bot must follow.
            </Label>
            <View style={local.suitGrid}>
              {suits.map((suit) => {
                const isSelected = selected === suit;
                const red = suit === "H" || suit === "D";
                return (
                  <Pressable
                    key={suit}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setSelected(suit)}
                    style={[
                      local.suitTile,
                      isSelected && local.suitTileSelected,
                    ]}
                  >
                    <Text
                      style={[
                        local.suitTileSymbol,
                        { color: red ? colors.coral : colors.text },
                      ]}
                    >
                      {symbols[suit]}
                    </Text>
                    <Text style={local.suitTileLabel}>
                      {isSelected ? "✓ " : ""}
                      {suitNames[suit]} {symbols[suit]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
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

const local = StyleSheet.create({
  hud: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 4,
    gap: 6,
  },
  hudTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  scoreBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  scoreBarText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  scoreBarHint: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: "700",
  },
  arenaScroll: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
    flexGrow: 1,
    justifyContent: "center",
  },
  botPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  miniStack: {
    flexDirection: "row",
    alignItems: "center",
  },
  botText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  tableMat: {
    backgroundColor: colors.tableMid,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 10,
    alignItems: "center",
  },
  pilesRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 22,
  },
  pileCol: {
    alignItems: "center",
    gap: 5,
  },
  pileTag: {
    color: colors.mutedText,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  drawCount: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: "700",
  },
  suitPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  suitDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  suitPillText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  calledByText: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 4,
  },
  bottomDock: {
    paddingHorizontal: 12,
    paddingBottom: 6,
    gap: 5,
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 10,
    borderRadius: 16,
    gap: 5,
  },
  errorBox: {
    backgroundColor: colors.coralDim,
    borderColor: colors.coral,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  errorText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  handLabel: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "#060A14EB",
    justifyContent: "center",
    padding: 20,
  },
  suitGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  suitTile: {
    width: "48%",
    minHeight: 82,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    gap: 4,
  },
  suitTileSelected: {
    borderColor: colors.teal,
    borderWidth: 2,
    backgroundColor: colors.tealDim,
  },
  suitTileSymbol: {
    fontSize: 28,
    lineHeight: 32,
  },
  suitTileLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
    textAlign: "center",
  },
  resultHero: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
  },
  resultBadge: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  resultBadgeText: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },
  scoreTableRow: {
    gap: 2,
  },
  scorePlayer: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  scoreDetail: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  scoreDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  saveBox: {
    backgroundColor: colors.tableMid,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultActionsRow: {
    flexDirection: "row",
    gap: 12,
  },
});
