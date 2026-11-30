import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import {
  Action,
  Player,
  State,
  applyAction,
  deal,
  legalActions,
  version,
} from "./engine";
import { chooseBotAction, observe } from "./bot";
import { history } from "../history/firebase";
import { MatchRecord } from "../history/outbox";

export { version } from "./engine";

function randomSeed(): number {
  try {
    const webCrypto = globalThis.crypto;
    if (webCrypto?.getRandomValues) {
      return webCrypto.getRandomValues(new Uint32Array(1))[0]!;
    }
    const expoCrypto = require("expo-crypto") as typeof import("expo-crypto");
    return expoCrypto.getRandomValues(new Uint32Array(1))[0]!;
  } catch {
    return (Math.random() * 0x100000000) >>> 0;
  }
}

function randomMatchId(): string {
  try {
    const webCrypto = globalThis.crypto;
    if (webCrypto?.randomUUID) {
      return webCrypto.randomUUID();
    }
    const expoCrypto = require("expo-crypto") as typeof import("expo-crypto");
    return expoCrypto.randomUUID();
  } catch {
    const hex = Array.from({ length: 16 }, () =>
      Math.floor(Math.random() * 256),
    );
    hex[6] = (hex[6]! & 0x0f) | 0x40;
    hex[8] = (hex[8]! & 0x3f) | 0x80;
    const h = hex.map((b) => b.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
}

const fresh = () => deal(randomMatchId(), randomSeed());
function useController() {
  const [state, setState] = useState<State>(fresh);
  const current = useRef(state);
  const [active, changeActive] = useState(false);
  const activeRef = useRef(false);
  const setActive = useCallback((value: boolean) => {
    activeRef.current = value;
    changeActive(value);
  }, []);
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  const [error, setError] = useState("");
  const [saveStatus, setSaveStatus] = useState("Not saved");
  const completed = useRef(new Map<string, MatchRecord>());
  const confirmed = useRef(new Set<string>());
  const dispatch = useCallback(
    (actor: Player, action: Action, token: string) => {
      const s = current.current;
      if (version(s) !== token) {
        setError("That turn has already changed.");
        return;
      }
      const result = applyAction(s, actor, action, s.revision);
      if (result.error) {
        setError(result.error);
        return;
      }
      current.current = result.state;
      setState(result.state);
      setError("");
    },
    [],
  );
  const restart = useCallback(() => {
    const s = fresh();
    current.current = s;
    setState(s);
    setError("");
    setSaveStatus("Not saved");
  }, []);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) =>
      setForeground(s === "active"),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (
      !active ||
      !foreground ||
      state.actor !== "bot" ||
      !["turn", "suit"].includes(state.phase)
    )
      return;
    const token = version(state);
    const action = chooseBotAction(observe(state));
    const timer = setTimeout(() => {
      if (
        activeRef.current &&
        AppState.currentState === "active" &&
        version(current.current) === token
      )
        dispatch("bot", action, token);
    }, 650);
    return () => clearTimeout(timer);
  }, [state, active, foreground, dispatch]);
  const retry = useCallback(async (id: string) => {
    if (confirmed.current.has(id)) return;
    if (current.current.matchId === id) setSaveStatus("Saving result…");
    const timer = setTimeout(() => {
      if (current.current.matchId === id)
        setSaveStatus("Still pending · not confirmed. Retry is available.");
    }, 8000);
    try {
      const record = completed.current.get(id);
      if (record) await history.enqueue(record);
      await history.retry(id);
      confirmed.current.add(id);
      if (current.current.matchId === id) setSaveStatus("Saved to history");
    } catch (e) {
      if (current.current.matchId === id)
        setSaveStatus(
          `Could not save · Retry. ${e instanceof Error ? e.message : "Unknown error"}`,
        );
    } finally {
      clearTimeout(timer);
    }
  }, []);
  useEffect(() => {
    if (state.phase !== "match" || completed.current.has(state.matchId)) return;
    const record: MatchRecord = {
      schemaVersion: 1,
      matchId: state.matchId,
      completedAt: Date.now(),
      winner: state.result!.matchWinner!,
      humanScore: state.totals.human,
      botScore: state.totals.bot,
      roundCount: state.round,
    };
    completed.current.set(state.matchId, record);
    void history
      .enqueue(record)
      .then(() => retry(record.matchId))
      .catch((e) => setSaveStatus(`Could not retain result: ${String(e)}`));
  }, [state, retry]);
  useEffect(() => {
    void history.retryAll().catch(() => {});
  }, []);
  return {
    state,
    actions: legalActions(state, "human"),
    dispatch,
    restart,
    error,
    saveStatus,
    retry: () => retry(state.matchId),
    setActive,
  };
}
const Context = createContext<ReturnType<typeof useController> | null>(null);
export function MatchProvider({ children }: { children: React.ReactNode }) {
  const controller = useController();
  return <Context.Provider value={controller}>{children}</Context.Provider>;
}
export function useMatch() {
  const value = useContext(Context);
  if (!value) throw new Error("Missing match provider");
  return value;
}
