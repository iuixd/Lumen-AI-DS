// Same composition consumers load as `@lumen/ui/tailwind-preset`.
const lumenPreset = require("../ui/src/styles/tailwind-preset.cjs");
const { screens } = require("@lumen/tokens/tailwind-preset").theme.extend;
const plugin = require("tailwindcss/plugin");

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [lumenPreset],
  content: [
    "../ui/src/**/*.{ts,tsx,mdx}",
    "../patterns/src/**/*.{ts,tsx,mdx}",
    "./.storybook/**/*.{ts,tsx,mdx}",
    "./src/**/*.{ts,tsx,mdx}"
  ],
  plugins: [
    // `pane-tablet:` and `pane-desktop:` follow the width of a container named
    // "pane", not the window: Storybook's panels resize the page on their own.
    // The sizes are Lumen's breakpoints; a container query cannot read a CSS variable.
    plugin(({ addVariant }) => {
      for (const [name, width] of Object.entries(screens))
        addVariant(`pane-${name}`, `@container pane (min-width: ${width})`);
    })
  ]
};
