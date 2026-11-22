import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence,
  signInAnonymously,
  getAuth,
  browserLocalPersistence,
} from "firebase/auth";
import {
  collection,
  doc,
  getDocsFromServer,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import { Platform } from "react-native";
import { HistoryRepository, MatchRecord } from "./outbox";

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
let client: ReturnType<typeof setup> | undefined;
function setup() {
  if (!config.apiKey || !config.projectId || !config.appId)
    throw new Error(
      "Firebase is not configured. Results remain pending on this device.",
    );
  const app = getApps().length ? getApp() : initializeApp(config);
  let auth;
  try {
    auth = initializeAuth(app, {
      persistence:
        Platform.OS === "web"
          ? browserLocalPersistence
          : getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if ((error as { code?: string }).code !== "auth/already-initialized")
      throw error;
    auth = getAuth(app);
  }
  return { auth, db: getFirestore(app) };
}
let authenticating: Promise<string> | undefined;
async function uid() {
  client ??= setup();
  const auth = client.auth;
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser.uid;
  authenticating ??= signInAnonymously(auth)
    .then((r) => r.user.uid)
    .finally(() => {
      authenticating = undefined;
    });
  return authenticating;
}
export const history = new HistoryRepository(AsyncStorage, {
  uid,
  async write(record) {
    const { completedAt, ...data } = record;
    await setDoc(
      doc(client!.db, "users", record.ownerUid, "matches", record.matchId),
      { ...data, completedAt: Timestamp.fromMillis(completedAt) },
    );
  },
  async list() {
    const owner = await uid();
    const snapshot = await getDocsFromServer(
      query(
        collection(client!.db, "users", owner, "matches"),
        orderBy("completedAt", "desc"),
        limit(50),
      ),
    );
    return snapshot.docs.map((d) => {
      const r = d.data();
      return {
        ...r,
        completedAt: (r.completedAt as Timestamp).toMillis(),
      } as MatchRecord;
    });
  },
});
