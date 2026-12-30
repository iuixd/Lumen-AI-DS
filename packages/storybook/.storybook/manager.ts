import { addons } from "@storybook/manager-api";
import { create } from "@storybook/theming";
import "./keep-page";
import "./sidebar-accordion";

// Storybook's own app chrome (sidebar/toolbar) — not the Lumen design
// system's own component colors, which stay on their own brand palette and
// are toggled separately via the light/dark switcher in the toolbar.
addons.setConfig({
  // The addon panel opens on the right, on the Accessibility tab. Storybook
  // remembers each person's own choice after they change it.
  panelPosition: "right",
  // Wide enough for all three tabs; at the default 400, Accessibility moves
  // into an "Addons" menu.
  rightPanelWidth: 480,
  selectedPanel: "storybook/a11y/panel",
  // Every group starts closed. Search still finds everything inside.
  sidebar: {
    // The page from before each token view had its own. Its address still works.
    filters: { replacedPages: ({ id }) => id !== "foundations--docs" },
    collapsedRoots: [
      "foundations",
      "actions",
      "forms",
      "file-upload",
      "navigation",
      "menus-and-overlays",
      "feedback",
      "data-display",
      "layout",
      "brand",
      "ai-components",
      "patterns"
    ]
  },
  theme: create({
    base: "light",
    brandTitle: "Lumen AI Design System",
    brandImage: "./Lumen-anim-logo-96.png",
    brandUrl: "./",
    brandTarget: "_self",
    colorSecondary: "#0096B7",
    // Sidebar.tsx uses `theme.background.app` (this key) exclusively for
    // the left navigation panel's background — no other chrome region
    // reads it, so this only recolors the sidebar.
    appBg: "#FFFFFF",
    // Layout.tsx's ContentContainer (the Docs/Story page area, to the
    // right of the sidebar) and the addon panel both read
    // `theme.background.content` (this key) — Storybook doesn't expose a
    // Docs-page-only background key.
    appContentBg: "#FFFFFF",
    // The top canvas toolbar and the addon-panel tab-strip header both
    // read `theme.barBg` (bar.tsx's `Bar` component) — a separate key
    // from appBg/appContentBg above.
    barBg: "#FFFFFF",
    barSelectedColor: "#0096B7",
    barHoverColor: "#0096B7"
    // Controls addon panel's shadow/bevel + radius are handled in
    // manager-head.html instead of here — `inputBorder`/`inputBorderRadius`
    // type-check against ThemeVars but the Controls addon's Form.Textarea/
    // Form.Select don't actually consume them, so they were a no-op.
  })
});
