// Public Tailwind CSS 3 preset for applications that consume @lumen/ui
// (`require("@lumen/ui/tailwind-preset")`). It composes the two presets every
// @lumen/ui component needs, in the same order Storybook and this package use:
//
// 1. @lumen/tokens' generated preset — Lumen's semantic token theme keys.
// 2. shadcn-tailwind-preset.cjs — the color/radius/aria keys shadcn-sourced
//    components (Card, Input, Button, ...) are written against. Without it,
//    classes such as `bg-card` and `text-foreground` compile to nothing and
//    those components render unstyled.
//
// Pair it with `@lumen/ui/shadcn.css`, which defines the CSS variables the
// second preset points at. A preset cannot set the consumer's `content`
// globs; the application must also scan `node_modules/@lumen/ui/src`.
/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require("@lumen/tokens/tailwind-preset"), require("./shadcn-tailwind-preset.cjs")]
};
