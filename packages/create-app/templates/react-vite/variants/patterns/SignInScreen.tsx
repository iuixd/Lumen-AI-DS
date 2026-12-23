import { useRef } from "react";
import { EnterpriseLoginPage } from "@lumen/patterns";
import type { DemoUser } from "./mock-ai";

/** How long the "You're signed in" screen stays up before the workspace opens. */
const DONE_SCREEN_MS = 1200;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : "there";
}

/**
 * Demo sign-in built on @lumen/patterns' EnterpriseLoginPage. Every callback is
 * mocked: any email and password are accepted, any 6-digit code passes MFA, and
 * passkey or SSO sign-in succeeds after a short delay. Replace these handlers
 * with your real authentication calls.
 */
export function SignInScreen({ onSignedIn }: { onSignedIn: (user: DemoUser) => void }) {
  const email = useRef("demo@example.com");

  function finish() {
    setTimeout(
      () => onSignedIn({ name: nameFromEmail(email.current), email: email.current }),
      DONE_SCREEN_MS
    );
  }

  return (
    <EnterpriseLoginPage
      orgName="Lumen Demo"
      heroTitle="Sign in to your AI workspace"
      heroDescription="This is a demo: any email and password work, and any 6-digit code passes verification."
      onSubmitCredentials={async (value) => {
        await wait(600);
        if (!value.includes("@"))
          return { success: false, error: "Enter an email address, such as demo@example.com." };
        email.current = value;
        return { success: true };
      }}
      onVerifyMfaCode={async (code) => {
        await wait(600);
        return /^\d{6}$/.test(code);
      }}
      onStartPasskey={async () => {
        await wait(1200);
        return true;
      }}
      onSsoSignIn={() => {
        setTimeout(() => onSignedIn({ name: "SSO User", email: "sso.user@example.com" }), 800);
      }}
      onComplete={finish}
    />
  );
}
