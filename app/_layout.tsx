import { Stack } from "expo-router";
import { MatchProvider } from "../src/game/MatchProvider";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
export default function Layout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <MatchProvider>
        <Stack screenOptions={{ headerShown: false, gestureEnabled: false }} />
      </MatchProvider>
    </SafeAreaProvider>
  );
}
