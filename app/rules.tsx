import { router } from "expo-router";
import { Button, Label, Page, Panel } from "../src/components/ui";
export default function Rules() {
  return (
    <Page>
      <Label heading>How to Play</Label>
      <Button label="Back" onPress={() => router.back()} />
      {[
        [
          "Goal",
          "Play against one bot across rounds. Points are penalties for cards left in your hand. Lower is better.",
        ],
        [
          "Your turn",
          "Match the active suit or the top rank. Or draw one, even if you can play. Drawing ends your turn. Seven cards each; an opening 8 has no effect.",
        ],
        [
          "Special cards",
          "2: respond with any 2 or draw the stacked amount. A♠: pass with any Ace or draw five (it stays five). 8: play any 8 or accept a skip, drawing zero. Pending effects block wild cards.",
        ],
        [
          "Wild cards",
          "Jack: play freely on a normal turn, then call a suit. 7♥: immediately win the round, but your remaining hand still scores. A final Jack needs no call.",
        ],
        [
          "Round scores",
          "7♥ and A♠: 100. 2, 8 and Jack: 30. Other Aces: 20. 10, Queen and King: 10. Others: 5. A final 2 or A♠ forces the opponent’s draw before scoring, without a counter.",
        ],
        [
          "Winning a match",
          "At 502 or more, a player is eliminated—even a round winner. If both reach 502, the lower total wins; equal totals use the round winner (project fallback). The lower scorer of the previous round starts next; a tie uses its winner.",
        ],
        [
          "When cards run out",
          "Older discards are recycled, keeping the top. Project fallbacks: an unfillable penalty draws only available cards; an unavailable ordinary draw requires a legal play, otherwise a no-card pass.",
        ],
        [
          "Private history",
          "Completed matches can sync to Firebase for this installation’s anonymous account. Clearing app data or reinstalling can lose access. Offline results stay pending until confirmed.",
        ],
      ].map(([title, text]) => (
        <Panel key={title}>
          <Label heading>{title}</Label>
          <Label>{text}</Label>
        </Panel>
      ))}
    </Page>
  );
}
