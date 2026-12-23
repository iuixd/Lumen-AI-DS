import { useState } from "react";
import type { DemoUser } from "./mock-ai";
import { SignInScreen } from "./SignInScreen";
import { Workspace } from "./Workspace";

/**
 * Demo shell: a sign-in screen, then an AI workspace backed by the local mock
 * in src/mock-ai.ts. No backend is involved; signing out returns to sign-in.
 */
export function App() {
  const [user, setUser] = useState<DemoUser | null>(null);

  if (!user) return <SignInScreen onSignedIn={setUser} />;
  return <Workspace user={user} onSignOut={() => setUser(null)} />;
}
