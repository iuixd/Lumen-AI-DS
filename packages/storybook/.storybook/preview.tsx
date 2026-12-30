import type { Preview } from "@storybook/react";
import { withThemeByDataAttribute } from "@storybook/addon-themes";
import { DocsPage } from "./DocsPage";
import { PreviewThemeSync } from "./PreviewThemeSync";
import "./tailwind.css";

const preview: Preview = {
  parameters: {
    layout: "padded",
    docs: {
      container: PreviewThemeSync,
      page: DocsPage,
      canvas: { withToolbar: true },
      // Default (inline: true) renders each <Canvas> story directly inside
      // the docs page's own DOM instead of its own document, so it never
      // picks up the decorator/tailwind.css background — the light/dark
      // toggle has no visible effect inside Canvas boxes. Forcing a real
      // per-story iframe (matching the standalone Canvas tab) fixes that.
      story: { inline: false, iframeHeight: 120 }
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i
      }
    },
    options: {
      // Storybook runs this function on its own while it builds the sidebar, so it
      // cannot use anything from outside. It is a function because the settings
      // object puts the page of a component below its stories when that page is
      // an MDX file, and above them when Storybook generates it.
      // @ts-expect-error Storybook runs this as JavaScript, so types would break it.
      storySort: (a, b) => {
        if (a.title === b.title) return Number(b.type === "docs") - Number(a.type === "docs");

        const groups = [
          "Introduction",
          "Use fewer AI tokens",
          "Maturity and conformance",
          "Foundations",
          "Actions",
          "Forms",
          "File upload",
          "Navigation",
          "Menus and overlays",
          "Feedback",
          "Data display",
          "Layout",
          "Brand",
          "AI Components",
          "Patterns"
        ];
        const foundations = [
          "Palettes",
          "Color Roles",
          "Font Families",
          "Typography",
          "Radius",
          "Motion",
          "Size",
          "Opacity"
        ];
        const [groupA, nameA = ""] = a.title.split("/");
        const [groupB, nameB = ""] = b.title.split("/");
        // A group that is not in the list goes last. Storybook opens the first page
        // at the home address, and counts pages that the sidebar does not show.
        const order = [...groups, ...[groupA, groupB].sort()];
        if (groupA !== groupB) return order.indexOf(groupA) - order.indexOf(groupB);
        if (groupA === "Foundations")
          return foundations.indexOf(nameA) - foundations.indexOf(nameB);
        return nameA.localeCompare(nameB, undefined, { numeric: true, sensitivity: "accent" });
      }
    }
  },
  decorators: [
    withThemeByDataAttribute({
      themes: { light: "light", dark: "dark" },
      defaultTheme: "light",
      attributeName: "data-theme"
    })
  ]
};

export default preview;
