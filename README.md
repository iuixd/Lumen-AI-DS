# Lumen AI Design System

Lumen gives you ready-made React components and design tokens for building SaaS
and AI products. AI tools such as Claude can read its rules and build with it
correctly.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/lumen-motion-still.png">
  <img src="docs/images/lumen-motion-web.webp" alt="Illustrated walkthrough in four steps: create a React app, install Lumen, paste a prompt into Claude Code, and use the finished support dashboard with an AI summary, reply drafts, and a ticket assistant">
</picture>

_From an empty folder to an AI-native dashboard, using
[one prompt](#try-it-with-claude). Illustrated and sped up; the AI replies are
samples. [Watch the full-quality video](docs/images/lumen-motion-web.mp4)._

[![CI](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/ci.yml/badge.svg)](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/ci.yml)
[![Storybook deployment](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/deploy-storybook.yml/badge.svg)](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/deploy-storybook.yml)

> **Status:** Lumen's components are experimental and may still change. See the
> [support matrix](docs/component-support-matrix.md).

## What do you want to do?

**🟢 Build an app with Lumen**<br>
You add Lumen to your own project. You do not clone this repository.<br>
→ **[Start here: 6 steps](#build-an-app-with-lumen)**

**🛠️ Change Lumen itself**<br>
You edit Lumen's tokens, components, or documentation. You clone this repository.<br>
→ [Go to the contributing guide](CONTRIBUTING.md)

**👀 Only looking?**<br>
You see every component live, without installing anything.<br>
→ [Open Storybook](https://iuixd.github.io/Lumen-AI-DS/)

<!-- Keeps older links to this section working. -->

<a id="use-lumen-in-a-product-application"></a>

## Build an app with Lumen

**How it works:** you install Lumen's packages in your app, Tailwind CSS
generates the styles, and you import components from `@lumen/ui`.

**You need:** Node.js 22 with Corepack, and React 18 or later. Lumen uses
Tailwind CSS 3.4. Tailwind CSS 4 is not supported yet.

### 1. Create a React app

If you already have a React and Vite app, open its folder and go to step 2. Use
Vite 6. Vite 5 has known security problems with no fix available, and Lumen does
not build with Vite 8 yet.

```bash
corepack pnpm create vite@6 my-app --template react-ts
cd my-app
```

Then **open the `my-app` folder in your editor**, not the folder above it. Every
file in the next steps goes inside `my-app`.

### 2. Install Lumen

Run both commands in your app's folder:

```bash
corepack pnpm add -D --allow-build=esbuild tailwindcss@3.4 postcss autoprefixer
corepack pnpm add https://github.com/iuixd/Lumen-AI-DS/releases/download/tokens-v1.2.2/lumen-tokens-1.2.2.tgz https://github.com/iuixd/Lumen-AI-DS/releases/download/ui-v1.2.11/lumen-ui-1.2.11.tgz
```

The links install `@lumen/tokens` 1.2.2 and `@lumen/ui` 1.2.11, the latest versions
on 2026-12-28. For newer versions, copy the `.tgz` links from the
[releases page](https://github.com/iuixd/Lumen-AI-DS/releases). Do not run
`pnpm add @lumen/ui`, because Lumen is not on the npm registry.

### 3. Add two config files

Create both files inside `my-app`, in the same folder as `package.json`:

```text
my-app/
├── index.html
├── package.json
├── postcss.config.cjs     ← new
├── tailwind.config.cjs    ← new
└── src/
    ├── App.tsx
    └── index.css
```

`postcss.config.cjs`:

```js
module.exports = {
  plugins: { tailwindcss: {}, autoprefixer: {} }
};
```

`tailwind.config.cjs`:

```js
module.exports = {
  presets: [require("@lumen/ui/tailwind-preset")],
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./node_modules/@lumen/ui/src/**/*.{ts,tsx}",
    "!./node_modules/@lumen/ui/src/**/*.{test,stories}.{ts,tsx}"
  ]
};
```

**If you later see** `Cannot find module 'tailwindcss'`, these files are probably in
the folder above `my-app`. Move them into `my-app` and start the app again.

### 4. Add the styles

Replace everything in `src/index.css` with these lines, in this order. In an
existing app, put them at the top of the file instead.

```css
@import "@lumen/ui/fonts.css";
@import "@lumen/tokens/css";
@import "@lumen/ui/shadcn.css";

@tailwind base;
@tailwind components;
@tailwind utilities;
```

### 5. Show a component

Replace everything in `src/App.tsx`:

```tsx
import { Button, Card, CardContent, CardHeader, CardTitle } from "@lumen/ui";

export default function App() {
  return (
    <main className="min-h-screen bg-background-app p-layout-md">
      <Card>
        <CardHeader>
          <CardTitle>Your first Lumen screen</CardTitle>
        </CardHeader>
        <CardContent>
          <Button>Get started</Button>
        </CardContent>
      </Card>
    </main>
  );
}
```

Start the app, then open the address it prints:

```bash
corepack pnpm dev
```

**You should now see** a card titled "Your first Lumen screen" with a red **Get
started** button. If it has no styling, check steps 3 and 4, then restart the
app.

### 6. Switch to the dark theme

In `index.html`, change `<html lang="en">` to
`<html lang="en" data-theme="dark">`.

**You should now see** a dark page and card. Setup is complete.

### Next steps

- [Try it with Claude](#try-it-with-claude), and let AI build your next page.
- Copy component code from [Storybook](https://iuixd.github.io/Lumen-AI-DS/).
- Add ready-made screens, forms, or Next.js: see
  [Optional setup](docs/optional-setup.md).

## AI-ready design system

Lumen installs with instructions for AI agents, so they use its real components
instead of inventing new ones.

### Try it with Claude

Open [Claude Code](https://claude.com/claude-code) in your app's folder and paste
this prompt. It replaces `src/App.tsx` with an AI-native support dashboard:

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

You should get a page like the one at the top, in about 3 to 4 minutes. The AI is
simulated, so you do not need an AI service for the page. Claude Code itself may
need a paid plan or API credits.

- [More prompts](docs/ai-prompts.md): build a simpler page, ask for something
  Lumen does not have, or review your code.
- [Set up Claude for your project](docs/claude-code-integration.md), so it always
  follows Lumen's rules.
- [How it works](docs/ai-ready.md): the files that AI agents read.

## Learn more

- [About Lumen](docs/overview.md): packages, architecture, design workflow, and
  releases
- [Usage guide](docs/usage-guidelines.md)
- [Changelog](docs/changelog.md)
- [All documentation](docs)

### Guides by role

| Audience                  | Recommended starting point                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product and delivery      | [Storybook](https://iuixd.github.io/Lumen-AI-DS/) and the [roadmap](docs/roadmap.md)                                                                          |
| Designers                 | [Figma source](docs/figma-source.md), [design tokens](docs/design-tokens.md), and [design review](docs/design-review.md)                                      |
| Engineers                 | [Usage guide](docs/usage-guidelines.md), Storybook Docs, and [Build an app with Lumen](#build-an-app-with-lumen)                                              |
| Architects                | [Component architecture](docs/component-architecture.md), [project governance](docs/project-governance.md), and [versioning](docs/versioning-and-releases.md) |
| Accessibility specialists | [Accessibility requirements](docs/accessibility.md) and Storybook accessibility checks                                                                        |
| Contributors              | [Contributing guide](CONTRIBUTING.md) and [development guidelines](docs/development-guidelines.md)                                                            |
| AI-assisted teams         | [AI-ready design system](docs/ai-ready.md) and [Claude Code integration](docs/claude-code-integration.md)                                                     |

## Get help

- **Found a bug?** [Open an issue](https://github.com/iuixd/Lumen-AI-DS/issues).
- **Code does not match the design?** Add the `figma-sync` label and a link to the
  Figma node.
- **Want to contribute?** Read the [contributing guide](CONTRIBUTING.md).

Do not post passwords, private product details, or security problems in public
issues.

## License

[Apache License 2.0](LICENSE)
