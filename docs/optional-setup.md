# Optional setup

> Extras to add after you finish [Build an app with Lumen](../README.md#build-an-app-with-lumen).

You do not need any of these to get started.

- **Ready-made screens:** install `@lumen/patterns` from its own `.tgz` link on
  the releases page. Its version number differs from the other packages. Then add
  `"./node_modules/@lumen/patterns/src/**/*.{ts,tsx}"` and
  `"!./node_modules/@lumen/patterns/src/**/*.{test,stories}.{ts,tsx}"` to
  `content` in `tailwind.config.cjs`.
- **Forms:** to use `Form`, also install `react-hook-form`, in the range
  `@lumen/ui` depends on.
- **Next.js:** add `transpilePackages: ["@lumen/ui", "@lumen/patterns"]` to
  `next.config.js`. CI does not cover Next.js yet.
- **Unreleased changes:** install a Git commit with
  `"github:iuixd/Lumen-AI-DS#<commit>&path:packages/tokens"` and
  `&path:packages/ui`. This works only with pnpm. It installs TypeScript source,
  so also install `@types/node` and add `"node"` to `compilerOptions.types`.
- **Verify a download:** each release has a SHA-256 checksum and a build
  attestation. Run
  `gh attestation verify lumen-ui-1.2.0.tgz --repo iuixd/Lumen-AI-DS`.
- **Working example:** [`examples/react-vite`](../examples/react-vite) uses the same
  configuration. CI installs and builds it on Linux and Windows.
