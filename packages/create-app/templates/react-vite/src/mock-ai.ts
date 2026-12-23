import type { AIResponseCardSection } from "@lumen/ui";

/**
 * A local stand-in for a real AI backend, so this starter works with no API key
 * or network. Replace `generateResponse` with a call to your own model endpoint
 * when you are ready; the rest of the app only depends on its return shape.
 */

export interface DemoUser {
  name: string;
  email: string;
}

export interface MockResponse {
  title: string;
  model: string;
  sections: AIResponseCardSection[];
  suggestedAction: string;
  sourcesCount: number;
}

export const MOCK_MODEL = "mock-model-1";

const LATENCY_MS = 1200;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const RESPONSES: { keywords: string[]; build: (prompt: string) => MockResponse }[] = [
  {
    keywords: ["onboard", "signup", "sign up", "welcome"],
    build: () => ({
      title: "Customer onboarding flow",
      model: MOCK_MODEL,
      sourcesCount: 3,
      suggestedAction: "Draft the welcome email sequence",
      sections: [
        {
          title: "Recommended steps",
          bullets: [
            "Collect workspace name and team size on the first screen.",
            "Offer SSO or email sign-up, then verify the address.",
            "Import existing data with a guided, skippable step.",
            "Finish on a checklist with three quick wins."
          ]
        },
        {
          title: "Success metrics",
          table: {
            columns: [
              { key: "metric", header: "Metric" },
              { key: "target", header: "Target" }
            ],
            rows: [
              { metric: "Activation within 24h", target: "60%" },
              { metric: "Checklist completion", target: "45%" },
              { metric: "Day-7 retention", target: "35%" }
            ]
          }
        }
      ]
    })
  },
  {
    keywords: ["price", "pricing", "plan", "tier"],
    build: () => ({
      title: "Pricing tiers",
      model: MOCK_MODEL,
      sourcesCount: 2,
      suggestedAction: "Write the pricing page copy",
      sections: [
        {
          title: "Proposed tiers",
          table: {
            columns: [
              { key: "tier", header: "Tier" },
              { key: "price", header: "Price" },
              { key: "for", header: "Best for" }
            ],
            rows: [
              { tier: "Starter", price: "$0", for: "Individuals trying the product" },
              { tier: "Team", price: "$12 / seat", for: "Small teams" },
              { tier: "Enterprise", price: "Custom", for: "SSO, audit logs, data residency" }
            ]
          }
        },
        {
          title: "Notes",
          bullets: [
            "Bill annually with a 15% discount.",
            "Keep the free tier generous enough to share."
          ]
        }
      ]
    })
  }
];

function buildDefault(prompt: string): MockResponse {
  return {
    title: "Draft response",
    model: MOCK_MODEL,
    sourcesCount: 1,
    suggestedAction: "Turn this into a task list",
    sections: [
      {
        title: "Summary",
        bullets: [
          `You asked: "${prompt}".`,
          "This is a mock answer generated locally in src/mock-ai.ts.",
          "Try a prompt about onboarding or pricing to see richer responses."
        ]
      }
    ]
  };
}

/** Resolves after a short delay with a canned response; rejects when the prompt contains "error". */
export async function generateResponse(prompt: string): Promise<MockResponse> {
  await wait(LATENCY_MS);
  const text = prompt.toLowerCase();
  if (text.includes("error")) {
    throw new Error(
      'The mock model was asked to fail. Remove "error" from the prompt and try again.'
    );
  }
  const match = RESPONSES.find((entry) => entry.keywords.some((keyword) => text.includes(keyword)));
  return match ? match.build(prompt) : buildDefault(prompt);
}

/** A short chat reply for the assistant panel. */
export async function generateChatReply(message: string): Promise<string> {
  await wait(LATENCY_MS / 2);
  const text = message.toLowerCase();
  if (text.includes("error"))
    return "Something went wrong. This is the mock model's simulated error.";
  if (/\b(hello|hi|hey)\b/.test(text)) return "Hi! Ask me about onboarding or pricing.";
  return `Here's a mock reply to "${message}". Connect a real model in src/mock-ai.ts.`;
}
