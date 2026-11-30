import { router } from "expo-router";
import { View, Text, StyleSheet } from "react-native";
import { useMatch } from "../src/game/MatchProvider";
import {
  Button,
  Card,
  Label,
  Page,
  Panel,
  colors,
} from "../src/components/ui";

export default function Home() {
  const { restart } = useMatch();
  return (
    <Page>
      <View style={local.hero}>
        <View style={local.badge}>
          <Text style={local.badgeText}>MIDNIGHT CARD ROOM · 1V1</Text>
        </View>
        <Text style={local.wordmark}>
          502<Text style={{ color: colors.gold }}>●</Text>
        </Text>
        <Label heading>Card duel</Label>
        <Label muted>Play 502 against the bot.</Label>
      </View>

      <View style={local.fan}>
        <View style={{ transform: [{ rotate: "-10deg" }, { translateX: 12 }] }}>
          <Card card="S-A" large />
        </View>
        <View style={{ transform: [{ translateY: -10 }], zIndex: 2 }}>
          <Card card="H-7" large />
        </View>
        <View style={{ transform: [{ rotate: "10deg" }, { translateX: -12 }] }}>
          <Card back large />
        </View>
      </View>

      <Panel>
        <View style={local.statRow}>
          <View style={local.statBox}>
            <Text style={local.statValue}>52</Text>
            <Text style={local.statLabel}>Cards</Text>
          </View>
          <View style={local.divider} />
          <View style={local.statBox}>
            <Text style={local.statValue}>7</Text>
            <Text style={local.statLabel}>Dealt each</Text>
          </View>
          <View style={local.divider} />
          <View style={local.statBox}>
            <Text style={[local.statValue, { color: colors.coral }]}>502</Text>
            <Text style={local.statLabel}>Elimination</Text>
          </View>
        </View>
        <Label small muted center>
          Lower score wins · A round win is only the beginning.
        </Label>
      </Panel>

      <View style={local.actions}>
        <Button
          label="Play vs Bot"
          onPress={() => {
            restart();
            router.push("/game");
          }}
        />
        <View style={local.secondaryRow}>
          <View style={{ flex: 1 }}>
            <Button
              label="How to Play"
              variant="secondary"
              onPress={() => router.push("/rules")}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label="History"
              variant="secondary"
              onPress={() => router.push("/history")}
            />
          </View>
        </View>
      </View>
    </Page>
  );
}

const local = StyleSheet.create({
  hero: {
    paddingTop: 18,
    paddingBottom: 6,
    gap: 6,
    alignItems: "center",
  },
  badge: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 4,
  },
  badgeText: {
    color: colors.teal,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  wordmark: {
    color: colors.teal,
    fontSize: 72,
    fontWeight: "900",
    letterSpacing: -2,
    lineHeight: 78,
  },
  fan: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingVertical: 4,
  },
  statBox: {
    alignItems: "center",
    gap: 2,
    flex: 1,
  },
  statValue: {
    color: colors.teal,
    fontSize: 22,
    fontWeight: "900",
  },
  statLabel: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: "700",
  },
  divider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  actions: {
    gap: 12,
    marginTop: 4,
  },
  secondaryRow: {
    flexDirection: "row",
    gap: 12,
  },
});
