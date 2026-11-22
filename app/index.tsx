import { router } from "expo-router";
import { View, Text } from "react-native";
import { useMatch } from "../src/game/MatchProvider";
import {
  Button,
  Card,
  Label,
  Page,
  Panel,
  colors,
  styles,
} from "../src/components/ui";
export default function Home() {
  const { restart } = useMatch();
  return (
    <Page>
      <View style={{ paddingVertical: 36, gap: 16 }}>
        <Text style={{ color: colors.teal, fontSize: 80, fontWeight: "900" }}>
          502<Text style={{ color: colors.gold }}>●</Text>
        </Text>
        <Label heading>Card duel</Label>
        <Label>Play 502 against the bot.</Label>
      </View>
      <View style={styles.row}>
        <View style={{ transform: [{ rotate: "-8deg" }] }}>
          <Card card="H-7" large />
        </View>
        <View style={{ transform: [{ rotate: "8deg" }] }}>
          <Card back large />
        </View>
      </View>
      <Panel>
        <Label>One opponent. Every card counts.</Label>
        <Label>Lower score wins · A round win is only the beginning.</Label>
      </Panel>
      <Button
        label="Play vs Bot"
        onPress={() => {
          restart();
          router.push("/game");
        }}
      />
      <Button label="How to Play" onPress={() => router.push("/rules")} />
      <Button label="History" onPress={() => router.push("/history")} />
    </Page>
  );
}
