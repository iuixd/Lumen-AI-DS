/** @type {import('tailwindcss').Config} */
module.exports = {
  // Token theme keys plus the keys @lumen/ui's components are written against.
  presets: [require("@lumen/ui/tailwind-preset")],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    // @lumen/ui ships TypeScript source; Tailwind must scan it to emit its classes.
    "./node_modules/@lumen/ui/src/**/*.{ts,tsx}",
    "!./node_modules/@lumen/ui/src/**/*.{test,stories}.{ts,tsx}"
  ]
};
