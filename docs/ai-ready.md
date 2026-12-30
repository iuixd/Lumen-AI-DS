# AI-ready design system

> The files that tell AI coding agents and design tools how to use Lumen.

To try it, copy one of the [starter prompts](ai-prompts.md).

Lumen is built to be read by AI coding agents and design generators as
reliably as by people. Each release ships machine-readable descriptions of
itself, generated from source and checked in CI, so an agent applies the
installed version instead of guessing from examples.

| File                                                                                         | What an agent learns                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node_modules/@lumen/ui/llms.txt` ([web copy](https://iuixd.github.io/Lumen-AI-DS/llms.txt)) | Where to start: the rules for using Lumen, links to the files below, and every component with its Storybook page.                                                                                                   |
| `node_modules/@lumen/ui/bin/lookup.mjs`                                                      | One component, hook, type, icon, page pattern, or token at a time. Use it instead of opening the files below; see [Use fewer AI tokens](https://iuixd.github.io/Lumen-AI-DS/?path=/docs/use-fewer-ai-tokens--docs). |
| `@lumen/ui/component-registry.json`                                                          | Every component family: its import, each export's props (types with allowed values, defaults, deprecations), the element it renders, and the design tokens its styles use.                                          |
| `@lumen/patterns/pattern-registry.json`                                                      | Every page pattern: its import, props, the component families it composes, the tokens its styles use, and its Storybook page.                                                                                       |
| `@lumen/tokens/token-map.json`                                                               | Every design token: its CSS variable, light and dark values, and the Tailwind classes that apply it, including which spacing classes are Lumen tokens and which are core Tailwind.                                  |
| `@lumen/tokens/dtcg/lumen.resolver.json`                                                     | The same tokens in the DTCG 2025.10 format, for design tools and token pipelines, with light and dark themes and desktop, tablet, and mobile viewports.                                                             |
| [Storybook `index.json`](https://iuixd.github.io/Lumen-AI-DS/index.json)                     | Every story, for rendered examples.                                                                                                                                                                                 |

These files are generated, never hand-written: props come from the TypeScript
source, token dependencies from the compiled styles. `corepack pnpm
conformance` fails when the registry is stale, a registered export is wrong,
a component references a token that does not exist, or the DTCG export
disagrees with the CSS. To point your agents
at them, copy the [Claude Code snippet](claude-code-integration.md) into
your product's `CLAUDE.md`. [registry/README.md](../registry/README.md) explains
how each field is produced.

Not yet machine-readable: written usage guidance and examples for most
components, and automated checks on AI-generated product code. Both are on
the [roadmap](roadmap.md).
