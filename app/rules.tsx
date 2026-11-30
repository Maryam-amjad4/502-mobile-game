import { router } from "expo-router";
import { View, StyleSheet } from "react-native";
import { Button, Label, Page, Panel, colors } from "../src/components/ui";

const sections: Array<[string, string, "teal" | "coral" | "gold" | undefined]> =
  [
    [
      "Goal",
      "Play against one bot across rounds. Points are penalties for cards left in your hand. Lower is better.",
      "teal",
    ],
    [
      "Your turn",
      "Match the active suit or the top rank. Or draw one, even if you can play. Drawing ends your turn. Seven cards each; an opening 8 has no effect.",
      undefined,
    ],
    [
      "Special cards",
      "2: respond with any 2 or draw the stacked amount. A♠: pass with any Ace or draw five (it stays five). 8: play any 8 or accept a skip, drawing zero. Pending effects block wild cards.",
      "coral",
    ],
    [
      "Wild cards",
      "Jack: play freely on a normal turn, then call a suit. 7♥: immediately win the round, but your remaining hand still scores. A final Jack needs no call.",
      "gold",
    ],
    [
      "Round scores",
      "7♥ and A♠: 100. 2, 8 and Jack: 30. Other Aces: 20. 10, Queen and King: 10. Others: 5. A final 2 or A♠ forces the opponent’s draw before scoring, without a counter.",
      undefined,
    ],
    [
      "Winning a match",
      "At 502 or more, a player is eliminated—even a round winner. If both reach 502, the lower total wins; equal totals use the round winner (project fallback). The lower scorer of the previous round starts next; a tie uses its winner.",
      "gold",
    ],
    [
      "When cards run out",
      "Older discards are recycled, keeping the top. Project fallbacks: an unfillable penalty draws only available cards; an unavailable ordinary draw requires a legal play, otherwise a no-card pass.",
      undefined,
    ],
    [
      "Private history",
      "Completed matches can sync to Firebase for this installation’s anonymous account. Clearing app data or reinstalling can lose access. Offline results stay pending until confirmed.",
      undefined,
    ],
  ];

export default function Rules() {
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
          <Label heading>How to Play</Label>
        </View>
      </View>

      {sections.map(([title, text, accent]) => (
        <Panel key={title} accent={accent}>
          <View style={local.titleRow}>
            <View
              style={[
                local.dot,
                { backgroundColor: accent ? colors[accent] : colors.teal },
              ]}
            />
            <Label heading>{title}</Label>
          </View>
          <Label muted>{text}</Label>
        </Panel>
      ))}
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
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
