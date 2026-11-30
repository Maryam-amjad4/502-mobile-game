import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  findNodeHandle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useFocusEffect } from "expo-router";
import { Card as CardId, Suit, rank, suit } from "../game/engine";

export const colors = {
  table: "#0B1120",
  tableMid: "#111A2E",
  surface: "#18233C",
  surfaceElevated: "#202E4F",
  border: "#32446B",
  card: "#FAF7F0",
  cardEdge: "#E5DEC9",
  text: "#F1F5FF",
  mutedText: "#9EB0D1",
  teal: "#49E1D0",
  tealDim: "#1D4E55",
  coral: "#FF705E",
  coralDim: "#4E262B",
  gold: "#FFD166",
  goldDim: "#4D3E20",
  red: "#C2273E",
  ink: "#10172B",
  disabledBg: "#253352",
  disabledText: "#8092B8",
};

export const suitNames: Record<Suit, string> = {
  C: "Clubs",
  D: "Diamonds",
  H: "Hearts",
  S: "Spades",
};

export const symbols: Record<Suit, string> = {
  C: "♣",
  D: "♦",
  H: "♥",
  S: "♠",
};

export function Label({
  children,
  heading = false,
  muted = false,
  small = false,
  center = false,
}: {
  children: React.ReactNode;
  heading?: boolean;
  muted?: boolean;
  small?: boolean;
  center?: boolean;
}) {
  return (
    <Text
      accessibilityRole={heading ? "header" : undefined}
      style={[
        heading ? styles.heading : small ? styles.smallText : styles.text,
        muted && { color: colors.mutedText },
        center && { textAlign: "center" },
      ]}
    >
      {children}
    </Text>
  );
}

export function Button({
  label,
  onPress,
  disabled = false,
  tone = "teal",
  variant = "filled",
  compact = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "teal" | "coral" | "gold";
  variant?: "filled" | "secondary";
  compact?: boolean;
}) {
  const isSecondary = variant === "secondary" && !disabled;
  const bg = disabled
    ? colors.disabledBg
    : isSecondary
      ? colors.surfaceElevated
      : colors[tone];
  const borderColor = disabled
    ? colors.border
    : isSecondary
      ? colors.border
      : colors[tone];
  const textColor = disabled
    ? colors.disabledText
    : isSecondary
      ? colors.text
      : colors.ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        {
          backgroundColor: bg,
          borderColor,
          opacity: pressed && !disabled ? 0.84 : 1,
          transform: [{ scale: pressed && !disabled ? 0.985 : 1 }],
        },
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          compact && styles.buttonTextCompact,
          { color: textColor },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Page({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Panel({
  children,
  accent,
}: {
  children: React.ReactNode;
  accent?: "teal" | "coral" | "gold";
}) {
  return (
    <View
      style={[
        styles.panel,
        accent && {
          borderColor: colors[accent],
          borderWidth: 1.5,
        },
      ]}
    >
      {children}
    </View>
  );
}

const rankLabels: Record<string, string> = {
  A: "Ace",
  "2": "Two",
  "3": "Three",
  "4": "Four",
  "5": "Five",
  "6": "Six",
  "7": "Seven",
  "8": "Eight",
  "9": "Nine",
  "10": "Ten",
  J: "Jack",
  Q: "Queen",
  K: "King",
};

export function Card({
  card,
  back = false,
  playable = false,
  dimmed = false,
  onPress,
  large = false,
  mini = false,
}: {
  card?: CardId;
  back?: boolean;
  playable?: boolean;
  dimmed?: boolean;
  onPress?: () => void;
  large?: boolean;
  mini?: boolean;
}) {
  const s = card ? suit(card) : "C";
  const r = card ? rank(card) : "";
  const isRed = s === "H" || s === "D";
  const ink = isRed ? colors.red : colors.ink;
  const name = card
    ? `${rankLabels[r] ?? r} of ${suitNames[s]}`
    : "Face-down card";

  const specialTag =
    card === "H-7"
      ? "WIN"
      : card === "S-A"
        ? "+5"
        : r === "2"
          ? "+2"
          : r === "8"
            ? "SKIP"
            : r === "J"
              ? "WILD"
              : null;

  const content = (
    <View
      style={[
        styles.card,
        large && styles.largeCard,
        mini && styles.miniCard,
        back && styles.back,
        playable && styles.playable,
        dimmed && !playable && styles.dimmedCard,
      ]}
    >
      {back ? (
        <View style={styles.backInner}>
          <Text style={[styles.backMark, mini && { fontSize: 12 }]}>
            ◇{mini ? "" : "\n502"}
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.cardCornerTop}>
            <Text
              style={[
                styles.cornerRank,
                large && styles.cornerRankLarge,
                { color: ink },
              ]}
            >
              {r}
            </Text>
            <Text
              style={[
                styles.cornerSuit,
                large && styles.cornerSuitLarge,
                { color: ink },
              ]}
            >
              {symbols[s]}
            </Text>
          </View>

          <View style={styles.cardCenter}>
            <Text
              style={[
                styles.suit,
                large && styles.suitLarge,
                { color: ink },
              ]}
            >
              {symbols[s]}
            </Text>
          </View>

          <View style={styles.cardFooter}>
            {specialTag ? (
              <View
                style={[
                  styles.specialPill,
                  {
                    backgroundColor:
                      card === "H-7"
                        ? colors.gold
                        : card === "S-A" || r === "2"
                          ? colors.coral
                          : colors.surfaceElevated,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.specialPillText,
                    {
                      color:
                        card === "H-7" || card === "S-A" || r === "2"
                          ? colors.ink
                          : colors.text,
                    },
                  ]}
                >
                  {specialTag}
                </Text>
              </View>
            ) : (
              <Text style={[styles.cardCornerBottom, { color: ink }]}>
                {r}
                {symbols[s]}
              </Text>
            )}
            {playable && <Text style={styles.playBadge}>● Play</Text>}
          </View>
        </>
      )}
    </View>
  );

  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${playable ? "playable, play card" : "unavailable; tap for explanation"}`}
      onPress={onPress}
      style={({ pressed }) => ({
        transform: [{ translateY: pressed ? -6 : playable ? -4 : 0 }],
      })}
    >
      {content}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={name}>
      {content}
    </View>
  );
}

function useVisualMotion() {
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState(true);
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => sub.remove();
  }, []);
  return !reduced && focused && foreground;
}

// Motion consumes a committed revision; it has no callback into gameplay.
export function Motion({
  event,
  children,
  kind = "card",
}: {
  event: string;
  children: React.ReactNode;
  kind?: "card" | "status" | "result";
}) {
  const reduced = !useVisualMotion();
  const progress = useSharedValue(1);
  useEffect(() => {
    progress.value = reduced ? 1 : 0;
    progress.value = withTiming(1, {
      duration: reduced
        ? 0
        : kind === "result"
          ? 520
          : kind === "status"
            ? 200
            : 260,
    });
    return () => cancelAnimation(progress);
  }, [event, reduced, kind, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.65 + 0.35 * progress.value,
    transform: [
      {
        translateY:
          (1 - progress.value) *
          (kind === "result" ? 18 : kind === "card" ? 60 : 10),
      },
      { scale: 0.96 + 0.04 * progress.value },
      { rotate: `${(1 - progress.value) * -3}deg` },
    ],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

export function DrawFeedback({
  event,
  active,
  towardHuman,
}: {
  event: string;
  active: boolean;
  towardHuman: boolean;
}) {
  const reduced = !useVisualMotion();
  const progress = useSharedValue(1);
  useEffect(() => {
    if (active && !reduced) {
      progress.value = 0;
      progress.value = withTiming(1, { duration: 260 });
    } else progress.value = 1;
    return () => cancelAnimation(progress);
  }, [event, active, reduced, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: active && !reduced ? 1 - progress.value : 0,
    transform: [
      { translateY: progress.value * (towardHuman ? 100 : -100) },
      { scale: 1 - progress.value * 0.2 },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ position: "absolute", top: 0, left: 0 }, style]}
    >
      <Card back />
    </Animated.View>
  );
}

export function Announce({
  text,
  announcement = text,
  focus = false,
}: {
  text: string;
  announcement?: string;
  focus?: boolean;
}) {
  const ref = useRef<React.ComponentRef<typeof Text>>(null);
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);
  return (
    <Text
      ref={ref}
      onLayout={() => {
        if (focus && Platform.OS !== "web") {
          const handle = findNodeHandle(ref.current);
          if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
        }
      }}
      accessibilityRole={focus ? "header" : undefined}
      accessibilityLiveRegion="polite"
      style={focus ? styles.heading : styles.promptText}
    >
      {text}
    </Text>
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.table },
  page: { padding: 20, gap: 16, flexGrow: 1 },
  heading: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: -0.3,
  },
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  smallText: { fontSize: 13, lineHeight: 18, color: colors.text },
  promptText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.text,
  },
  button: {
    minHeight: 50,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonCompact: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: 0.2,
  },
  buttonTextCompact: {
    fontSize: 14,
    fontWeight: "700",
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  card: {
    width: 84,
    minHeight: 128,
    padding: 7,
    borderRadius: 13,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.cardEdge,
    justifyContent: "space-between",
    shadowColor: "#000000",
    shadowOpacity: 0.28,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  largeCard: {
    width: 112,
    minHeight: 164,
    padding: 10,
    borderRadius: 16,
  },
  miniCard: {
    width: 34,
    minHeight: 48,
    padding: 3,
    borderRadius: 7,
  },
  playable: {
    borderColor: colors.teal,
    borderWidth: 2.5,
    shadowColor: colors.teal,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  dimmedCard: {
    opacity: 0.78,
  },
  back: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.teal,
    borderWidth: 2,
    padding: 5,
    alignItems: "stretch",
    justifyContent: "center",
  },
  backInner: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: "#49E1D055",
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  backMark: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.teal,
    textAlign: "center",
    lineHeight: 24,
  },
  cardCornerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cornerRank: { fontSize: 17, fontWeight: "900", lineHeight: 20 },
  cornerRankLarge: { fontSize: 22, lineHeight: 25 },
  cornerSuit: { fontSize: 15, lineHeight: 18 },
  cornerSuitLarge: { fontSize: 19, lineHeight: 22 },
  cardCenter: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 2,
  },
  suit: { fontSize: 30, textAlign: "center", lineHeight: 34 },
  suitLarge: { fontSize: 42, lineHeight: 46 },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 18,
  },
  cardCornerBottom: {
    fontSize: 12,
    fontWeight: "800",
    opacity: 0.75,
  },
  specialPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  specialPillText: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  playBadge: {
    fontSize: 10,
    color: "#0C6B61",
    fontWeight: "900",
  },
  row: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
  },
});
