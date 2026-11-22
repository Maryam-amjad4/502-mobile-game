import type { Persistence, ReactNativeAsyncStorage } from "firebase/auth";

// Firebase 13's top-level public typings omit this RN-only export. Its installed
// @firebase/auth/dist/rn/index.rn.d.ts and runtime both export this exact API.
// Metro selects that RN implementation; browsers never invoke this function.
declare module "firebase/auth" {
  export function getReactNativePersistence(
    storage: ReactNativeAsyncStorage,
  ): Persistence;
}
