# @lumen/ui

React + TypeScript + Tailwind components built on `@lumen/tokens`. This is
Lumen's React reference implementation — see `docs/component-architecture.md`
§0: the tokens, framework-agnostic foundations, and component specifications
above it are the actual source of truth for the component contract, not
this package.

## Installation

Follow the root README's "Build an app with Lumen" quick start
(pnpm Git dependencies, `@lumen/ui/tailwind-preset`, and the CSS entry below);
`examples/react-vite` is a working copy. `@lumen/tokens` is a peer dependency,
so list it alongside `@lumen/ui` at the same tag or commit.

```css
/* src/index.css */
@import "@lumen/ui/fonts.css";
@import "@lumen/tokens/css";
@import "@lumen/ui/shadcn.css";

@tailwind base;
@tailwind components;
@tailwind utilities;
```

```tsx
import { Button } from "@lumen/ui";

function Example() {
  return <Button>Save changes</Button>;
}
```

Set `data-theme="dark"` on any ancestor element (typically your app's root)
to switch every component to dark mode — see `packages/tokens/README.md`.

## AI-ready: for AI coding agents and design generators

Lumen is an AI-ready design system. The package ships its own
machine-readable description, matching this version:

- `llms.txt` (`@lumen/ui/llms.txt`): start here. Rules, links, and every
  component with its Storybook page.
- `bin/lookup.mjs`: prints one component, hook, type, icon, page pattern, or token from
  the files below, so an agent does not have to read them whole. Run
  `node node_modules/@lumen/ui/bin/lookup.mjs Button`. It needs only Node.
- `component-registry.json` (`@lumen/ui/component-registry.json`): every
  component family with its import statement, each export's props (types
  with allowed values, defaults, deprecations, library origin), the DOM
  element it renders, and the design tokens its styles use. Generated from
  TypeScript source and compiled styles; see `registry/README.md` in the
  repository.
- `@lumen/tokens/token-map.json`: every token's CSS variable, values, and
  Tailwind classes.

## What's in this package

`src/index.ts` is the only supported import path (`@lumen/ui`) — internal
module paths may change without notice. Every component styles itself
exclusively with semantic tokens (CSS variables from `@lumen/tokens`); see
`docs/accessibility.md` and `CONTRIBUTING.md` at the repo root before adding
or changing a component.

### Primitives (`src/primitives/`)

AIButton, IconButton, CodeBlock, TextLink, Badge, FilterChip, ChoiceChip,
SegmentedControl (+ SegmentedControlOption), Radio, Icon, ThemeToggle,
KPICard, LumenLogo, plus the AI-capabilities helper module.

### Icons (`src/icons/generated/`)

A generated, `currentColor`-based icon set (import any icon by name, plus
the `IconName` type) — distinct from the fixed, non-recolorable brand/
illustration assets (`LumenLogo`, `FileUploadDropzone`'s file-type icons)
that ship as committed SVG files instead.

### shadcn-sourced components (`src/components/`)

The larger part of this package's surface: components adopted from
[shadcn/ui](https://ui.shadcn.com) and adapted onto Lumen's token system
(see `docs/shadcn-integration.md` for the adaptation conventions and
`docs/roadmap.md` Phase 15 for the rollout history). `components/internal/`
holds each one's generated, unbridged source; the public export is the
adapted version.

Button, ButtonGroup, Card, Tabs, Input, InputGroup, InputOTP, Pagination,
Avatar, Tooltip, Select, Switch, Checkbox, RadioGroup, Table, Calendar,
Chart, Dialog, Accordion, Alert, Separator, Skeleton, Progress,
AspectRatio, Kbd, Popover, DropdownMenu, Sheet, ScrollArea, HoverCard,
Slider, Textarea, Toggle, ToggleGroup, ContextMenu, Breadcrumb, Drawer,
Carousel, Item, Collapsible, Label, NavigationMenu, Form, Command, Menubar,
Resizable.

**Note on `Button`**: this is the canonical, current React `Button` contract
— `default | destructive | outline | secondary | ghost | link | neutral |
neutral-solid` variants, `default | sm | lg | icon` sizes, icons passed as
plain children (no `iconStart`/`iconEnd` props), native `disabled`.

### Composite (`src/composite/`)

Modal, DataTable, FormField, EmptyState, ContentState, Toast, SplitButton,
PageHeader, AIPanel, AIResponseCard, FileUploadDropzone,
FileUploadProgressList.

### Layout (`src/layout/`)

Container, Stack, Grid, SideNav, AppShell, Footer.

### Utilities

`cn` (class-name merge helper, `@lumen/ui/lib/cn`) — the same conflict-
resolving utility every component in this package uses internally; reach
for it instead of plain string concatenation when composing your own
classes with a component's `className` prop.

## Framework support

This is Lumen's only framework package. `@lumen/web-components` and
`@lumen/angular` were removed on 2026-12-23 because no product consumed them.
Component contracts in `registry/` stay framework-neutral so another
framework can be added when a product needs one.

## Storybook

`pnpm storybook` from the repo root runs the live showcase — one page per
component with controls and auto-generated usage code. See
`docs/storybook-guidelines.md`.
