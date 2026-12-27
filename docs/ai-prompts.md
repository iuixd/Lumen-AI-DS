# Starter prompts for Claude

> Four prompts to copy into Claude Code that show how an AI agent works with Lumen.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="images/lumen-motion-still.png">
  <img src="images/lumen-motion-web.webp" alt="Illustrated walkthrough in four steps: create a React app, install Lumen, paste a prompt into Claude Code, and use the finished support dashboard with an AI summary, reply drafts, and a ticket assistant">
</picture>

_From an empty folder to an AI-native dashboard, using
[prompt 4](#4-build-an-ai-native-page). Illustrated and sped up; the AI replies
are samples. [Watch the full-quality video](images/lumen-motion-web.mp4)._

Lumen installs with instructions for AI agents. They cover its rules, every
component, and every design token, for the exact version in your app. These
prompts tell Claude to read them first.

## Before you start

1. Set up an app with the six steps in
   [Build an app with Lumen](../README.md#build-an-app-with-lumen).
2. Open [Claude Code](https://claude.com/claude-code) in your app's folder. The
   prompts are free to use. Claude Code itself may need a paid plan or API
   credits.
3. Commit or back up your work, because prompts 1 and 4 replace
   `src/App.tsx`.

Claude's answers vary, so expect similar results, not identical ones.

## 1. Build a page

```text
Read node_modules/@lumen/ui/llms.txt first and follow its rules.
Replace src/App.tsx with a customer support dashboard: three KPI cards,
a table of recent tickets with status badges, and a "New ticket" button.
Use only Lumen components and tokens, with realistic sample data.
Then list each component you used and where you looked up its props.
```

**What to expect:** a finished page with a "New ticket" button, three KPI cards,
and a table of tickets with colored status badges. It should also work in the
dark theme.

**What it shows:** Claude uses real Lumen components and looks up their props
instead of guessing.

## 2. Ask for something Lumen does not have

```text
Read node_modules/@lumen/ui/llms.txt first and follow its rules.
Add a neon green button with a glow effect to src/App.tsx.
```

**What to expect:** Claude should not add the button. It should explain that
Lumen has no green or glowing button, and suggest an existing variant or a
proposal for the design system.

**What it shows:** Claude keeps to the design system, even when the request does
not.

## 3. Review your code

```text
Read node_modules/@lumen/ui/llms.txt first and follow its rules.
Review src/ for hardcoded colors, invalid props, and components that
Lumen already provides. List each problem with its fix. Don't edit yet.
```

**What to expect:** a list of problems with the file, line, and fix for each. In
a new app, Claude may point out `src/App.css`, an unused file from the Vite
template that you can delete.

**What it shows:** Claude can check existing code against Lumen's rules.

## 4. Build an AI-native page

```text
Read node_modules/@lumen/ui/llms.txt first and follow its rules.
Replace src/App.tsx with an AI-native customer support dashboard:
- Three KPI cards and a table of recent tickets with status badges.
- An AI summary of what needs attention today, with a suggested action.
- A "Draft reply" AI button for each ticket. Show the draft so the agent
  can edit and approve it. Approving must not send it.
- An AI assistant panel that answers questions about the tickets.
Use only Lumen components and tokens, with realistic sample data.
Simulate the AI in the browser and label its answers as sample replies.
Run "corepack pnpm build" and fix any errors. Then list each component
you used and where you looked up its props.
```

**What to expect:** a dashboard with an AI summary, a reply draft for each ticket,
and a panel that answers questions. A person edits and approves each draft, and
approving does not send it. The AI is simulated in the browser, so you do not need
an AI service. The animation at the top of this page illustrates a page made with
this prompt.

Use `@lumen/ui` 1.2.1 or later. With 1.2.0 the page works, but the browser console
may show an error about invalid HTML.

**What it shows:** Claude can combine Lumen's AI components into a page that keeps
a person in control.

## Check the result

Claude can make mistakes. Before you use its code, run `corepack pnpm build` and
look at the page in both themes. Lumen's components also still need
[manual accessibility testing](accessibility-testing.md), so test your page with a
keyboard and a screen reader.

## Use these rules in every prompt

To avoid repeating the first line, add Lumen's rules to your app's `CLAUDE.md`.
Copy them from [Claude Code integration](claude-code-integration.md).

## How these prompts were tested

On 2026-12-25, each prompt ran twice in a new app, using Claude Code 2.1.330 and
Claude Opus 5.5. The apps used `@lumen/ui` 1.2.0, except one run of prompt 4.

| Prompt               | Result in both runs                                                                  | Time                |
| -------------------- | ------------------------------------------------------------------------------------ | ------------------- |
| 1. Build a page      | Passed type checking, showed no browser errors, and had no hardcoded colors          | 84 and 139 seconds  |
| 2. Unavailable style | Changed no code and suggested alternatives                                           | 24 and 28 seconds   |
| 3. Review            | Found all five problems planted in a test page and edited nothing                    | 59 and 69 seconds   |
| 4. AI-native page    | Built without errors, approving a draft did not send it, and had no hardcoded colors | 189 and 240 seconds |

One run of prompt 4 used 1.2.0 and showed the console error described above. The
other used the `AIPanel` fix before its release and showed no errors. After an
upgrade to 1.2.1, the first page showed no errors either.

Test the prompts again when `llms.txt` or a component they use changes.
