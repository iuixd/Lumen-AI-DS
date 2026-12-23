// Same composition consumers load as `@lumen/ui/tailwind-preset`.
const lumenPreset = require("./src/styles/tailwind-preset.cjs");

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [lumenPreset],
  content: ["./src/**/*.{ts,tsx}"]
};
