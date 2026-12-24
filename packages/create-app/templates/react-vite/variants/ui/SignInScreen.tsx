import { useState, type FormEvent } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Container,
  FormField,
  Input,
  Stack
} from "@lumen/ui";
import type { DemoUser } from "./mock-ai";

function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : "there";
}

/**
 * Demo sign-in built from @lumen/ui only (this app was generated without the
 * patterns package). Any email and password are accepted after a short delay.
 * Replace handleSubmit with your real authentication call.
 */
export function SignInScreen({ onSignedIn }: { onSignedIn: (user: DemoUser) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      email: email.includes("@") ? undefined : "Enter an email address, such as demo@example.com.",
      password: password ? undefined : "Enter any password. This demo accepts every password."
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setLoading(false);
    onSignedIn({ name: nameFromEmail(email), email });
  }

  return (
    <main className="flex min-h-screen items-center bg-[var(--color-background-app)] py-[var(--spacing-64)]">
      <Container size="sm">
        <Card>
          <form onSubmit={handleSubmit} noValidate>
            <CardHeader>
              <div>
                <Badge status="light-blue">Demo</Badge>
              </div>
              <CardTitle>Sign in to your AI workspace</CardTitle>
              <CardDescription>This is a demo: any email and password work.</CardDescription>
            </CardHeader>
            <CardContent>
              <Stack gap={16}>
                <FormField label="Email" htmlFor="email" required error={errors.email}>
                  <Input
                    id="email"
                    type="email"
                    aria-invalid={errors.email ? true : undefined}
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="demo@example.com"
                  />
                </FormField>
                <FormField label="Password" htmlFor="password" required error={errors.password}>
                  <Input
                    id="password"
                    type="password"
                    aria-invalid={errors.password ? true : undefined}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </FormField>
              </Stack>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in…" : "Sign in"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </Container>
    </main>
  );
}
