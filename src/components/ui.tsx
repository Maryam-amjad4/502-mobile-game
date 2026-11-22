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
  table: "#10172B",
  surface: "#1D2841",
  card: "#F7F4EC",
  text: "#EAF0FF",
  teal: "#49E1D0",
  coral: "#FF705E",
  gold: "#FFD166",
  red: "#B52E42",
};
export const suitNames: Record<Suit, string> = {
  C: "Clubs",
  D: "Diamonds",
  H: "Hearts",
  S: "Spades",
};
export const symbols: Record<Suit, string> = { C: "♣", D: "♦", H: "♥", S: "♠" };
export function Label({
  children,
  heading = false,
}: {
  children: React.ReactNode;
  heading?: boolean;
}) {
  return (
    <Text
      accessibilityRole={heading ? "header" : undefined}
      style={heading ? styles.heading : styles.text}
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
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "teal" | "coral" | "gold";
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: disabled ? colors.card : colors[tone],
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}
export function Page({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.page}>{children}</ScrollView>
    </SafeAreaView>
  );
}
export function Panel({ children }: { children: React.ReactNode }) {
  return <View style={styles.panel}>{children}</View>;
}
export function Card({
  card,
  back = false,
  playable = false,
  onPress,
  large = false,
}: {
  card?: CardId;
  back?: boolean;
  playable?: boolean;
  onPress?: () => void;
  large?: boolean;
}) {
  const s = card ? suit(card) : "C";
  const r = card ? rank(card) : "";
  const name = card
    ? `${({ A: "Ace", "2": "Two", "3": "Three", "4": "Four", "5": "Five", "6": "Six", "7": "Seven", "8": "Eight", "9": "Nine", "10": "Ten", J: "Jack", Q: "Queen", K: "King" } as Record<string, string>)[r] ?? r} of ${suitNames[s]}`
    : "Face-down card";
  const content = (
    <View
      style={[
        styles.card,
        large && styles.largeCard,
        back && styles.back,
        playable && styles.playable,
      ]}
    >
      {back ? (
        <Text style={styles.backMark}>◇{"\n"}502</Text>
      ) : (
        <>
          <Text
            style={[
              styles.rank,
              { color: s === "H" || s === "D" ? colors.red : colors.table },
            ]}
          >
            {r} {symbols[s]}
          </Text>
          <Text
            style={[
              styles.suit,
              { color: s === "H" || s === "D" ? colors.red : colors.table },
            ]}
          >
            {symbols[s]}
          </Text>
          <Text style={styles.cardHint}>
            {card === "H-7"
              ? "End round"
              : card === "S-A"
                ? "+5"
                : r === "2"
                  ? "+2"
                  : r === "8"
                    ? "Skip"
                    : r === "J"
                      ? "Wild"
                      : suitNames[s]}
          </Text>
          {playable && <Text style={styles.cardHint}>● Play</Text>}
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
        transform: [{ translateY: pressed ? -4 : 0 }],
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
          ? 600
          : kind === "status"
            ? 220
            : 280,
    });
    return () => cancelAnimation(progress);
  }, [event, reduced, kind, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.65 + 0.35 * progress.value,
    transform: [
      {
        translateY:
          (1 - progress.value) *
          (kind === "result" ? 20 : kind === "card" ? 80 : 12),
      },
      { scale: 0.96 + 0.04 * progress.value },
      { rotate: `${(1 - progress.value) * -4}deg` },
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
      style={focus ? styles.heading : styles.text}
    >
      {text}
    </Text>
  );
}
export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.table },
  page: { padding: 20, gap: 18, flexGrow: 1 },
  heading: { fontSize: 28, fontWeight: "800", color: colors.text },
  text: { fontSize: 16, lineHeight: 24, color: colors.text },
  button: {
    minHeight: 52,
    padding: 14,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: colors.table,
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: "#53617A",
  },
  card: {
    width: 88,
    minHeight: 138,
    padding: 8,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 3,
    borderColor: colors.card,
    justifyContent: "space-between",
  },
  largeCard: { width: 116, minHeight: 168 },
  playable: { borderColor: colors.teal },
  back: {
    backgroundColor: colors.surface,
    borderColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  backMark: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.teal,
    textAlign: "center",
  },
  rank: { fontSize: 22, fontWeight: "800" },
  suit: { fontSize: 32, textAlign: "center" },
  cardHint: {
    fontSize: 12,
    color: colors.table,
    fontWeight: "700",
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    flexWrap: "wrap",
  },
});
