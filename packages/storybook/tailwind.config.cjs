// Same composition consumers load as `@lumen/ui/tailwind-preset`.
const lumenPreset = require("../ui/src/styles/tailwind-preset.cjs");

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [lumenPreset],
  content: [
    "../ui/src/**/*.{ts,tsx,mdx}",
    "../patterns/src/**/*.{ts,tsx,mdx}",
    "./.storybook/**/*.{ts,tsx,mdx}",
    "./src/**/*.{ts,tsx,mdx}"
  ]
};
