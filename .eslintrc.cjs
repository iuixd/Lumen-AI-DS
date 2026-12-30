module.exports = {
  root: true,
  parser: "@typescript-eslint/parser",
  plugins: ["@typescript-eslint", "jsx-a11y", "@lumen"],
  extends: [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:jsx-a11y/recommended"
  ],
  rules: {
    "@lumen/no-invisible-shadow": "error",
    // Hard rule 1 in CLAUDE.md. `pnpm lint` also applies scripts/lint-baseline.json.
    "@lumen/no-hardcoded-values": [
      "error",
      {
        tokenMap: "packages/tokens/dist/token-map.json",
        gapHelp:
          "Do not use a near value as if it were equal: raise a token gap (docs/development-guidelines.md, section 6.6)."
      }
    ]
  },
  overrides: [
    { files: ["**/*.test.ts", "**/*.test.tsx"], rules: { "@lumen/no-hardcoded-values": "off" } }
  ],
  env: { browser: true, es2022: true, node: true },
  ignorePatterns: [
    "dist",
    "node_modules",
    "tsc-out",
    "packages/ui/src/icons/generated",
    "storybook-static",
    "apps"
  ]
};
