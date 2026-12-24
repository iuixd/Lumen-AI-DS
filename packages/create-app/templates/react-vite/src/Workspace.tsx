import { useState, type FormEvent } from "react";
import {
  AIPanel,
  AIResponseCard,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  ContentState,
  Input,
  Stack,
  ThemeToggle,
  type AIPanelMessage
} from "@lumen/ui";
import { generateChatReply, generateResponse, type DemoUser, type MockResponse } from "./mock-ai";

type Result =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; response: MockResponse };

const EXAMPLE_PROMPTS = [
  "Draft a customer onboarding flow",
  "Propose pricing tiers",
  "Show me an error"
];

/** Lumen's dark theme is on while `<html>` has `data-theme="dark"`. */
function setDarkTheme(dark: boolean) {
  if (dark) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
}

export function Workspace({ user, onSignOut }: { user: DemoUser; onSignOut: () => void }) {
  const [prompt, setPrompt] = useState("");
  const [lastPrompt, setLastPrompt] = useState("");
  const [result, setResult] = useState<Result>({ status: "idle" });
  const [messages, setMessages] = useState<AIPanelMessage[]>([
    { role: "assistant", content: `Hi ${user.name}! I'm a mock assistant. Ask me anything.` }
  ]);

  async function run(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLastPrompt(trimmed);
    setResult({ status: "loading" });
    try {
      setResult({ status: "done", response: await generateResponse(trimmed) });
    } catch (error) {
      setResult({
        status: "error",
        message: error instanceof Error ? error.message : String(error)
      });
    }
  }

  // Keeps the current card on screen; AIResponseCard shows its own spinner until this resolves.
  async function regenerate() {
    try {
      setResult({ status: "done", response: await generateResponse(lastPrompt) });
    } catch (error) {
      setResult({
        status: "error",
        message: error instanceof Error ? error.message : String(error)
      });
    }
  }

  function submitExample(text: string) {
    setPrompt(text);
    void run(text);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(prompt);
  }

  async function handleSend(value: string) {
    setMessages((prev) => [...prev, { role: "user", content: value }]);
    const reply = await generateChatReply(value);
    setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
  }

  return (
    <div className="min-h-screen bg-[var(--color-background-app)]">
      <header className="border-b border-[var(--color-border-default)] bg-[var(--color-background-default)]">
        <Container size="xl">
          <Stack
            direction="row"
            justify="between"
            align="center"
            wrap
            gap={8}
            className="py-[var(--spacing-12)]"
          >
            <Stack direction="row" gap={8} align="center">
              <span className="text-title-sm text-[var(--color-text-title)]">AI Workspace</span>
              <Badge status="light-blue">Demo · mock AI</Badge>
            </Stack>
            <Stack direction="row" gap={12} align="center">
              <span className="hidden text-body-sm text-[var(--color-text-muted)] tablet:inline">
                {user.email}
              </span>
              <ThemeToggle
                defaultChecked={document.documentElement.getAttribute("data-theme") === "dark"}
                onChange={(event) => setDarkTheme(event.target.checked)}
              />
              <Button variant="outline" size="sm" onClick={onSignOut}>
                Sign out
              </Button>
            </Stack>
          </Stack>
        </Container>
      </header>

      <main className="py-[var(--spacing-32)]">
        <Container size="xl">
          <div className="grid items-start gap-[var(--spacing-24)] lg:grid-cols-[minmax(0,1fr)_auto]">
            <Stack gap={24}>
              <Card>
                <CardHeader>
                  <CardTitle>Build your AI Starter product</CardTitle>
                  <CardDescription>
                    Responses come from src/mock-ai.ts. Swap it for your own model endpoint when you
                    are ready.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Stack gap={12}>
                    <form onSubmit={handleSubmit}>
                      <Stack direction="row" gap={8} align="center">
                        <Input
                          value={prompt}
                          onChange={(event) => setPrompt(event.target.value)}
                          placeholder="Ask the AI to draft a customer onboarding flow…"
                          aria-label="AI prompt"
                        />
                        <Button
                          type="submit"
                          disabled={!prompt.trim() || result.status === "loading"}
                        >
                          Generate
                        </Button>
                      </Stack>
                    </form>
                    <Stack direction="row" gap={8} wrap>
                      {EXAMPLE_PROMPTS.map((example) => (
                        <Button
                          key={example}
                          variant="ghost"
                          size="sm"
                          onClick={() => submitExample(example)}
                        >
                          {example}
                        </Button>
                      ))}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>

              <div aria-live="polite">
                {result.status === "idle" && (
                  <ContentState
                    state="empty"
                    title="No response yet"
                    description="Enter a prompt or pick an example to generate a mock response."
                  />
                )}
                {result.status === "loading" && (
                  <ContentState state="loading" title="Generating response…" />
                )}
                {result.status === "error" && (
                  <ContentState
                    state="error"
                    title="The response failed"
                    description={result.message}
                    action={
                      <Button
                        variant="outline"
                        onClick={() =>
                          submitExample(
                            lastPrompt.replace(/\b(an |the )?errors?\b/gi, "").trim() || "Hello"
                          )
                        }
                      >
                        Try again
                      </Button>
                    }
                  />
                )}
                {result.status === "done" && (
                  <AIResponseCard
                    title={result.response.title}
                    model={result.response.model}
                    sections={result.response.sections}
                    sourcesCount={result.response.sourcesCount}
                    suggestedAction={{
                      label: result.response.suggestedAction,
                      onClick: () => submitExample(result.response.suggestedAction)
                    }}
                    onRegenerate={regenerate}
                  />
                )}
              </div>
            </Stack>

            <AIPanel
              title="Assistant"
              messages={messages}
              inputPlaceholder="Ask the assistant…"
              onSend={(value) => void handleSend(value)}
            />
          </div>
        </Container>
      </main>
    </div>
  );
}
