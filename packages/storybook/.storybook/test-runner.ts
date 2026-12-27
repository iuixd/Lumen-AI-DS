import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getStoryContext, type TestRunnerConfig } from "@storybook/test-runner";
import { configureAxe, getViolations, injectAxe } from "axe-playwright";

/**
 * Automated accessibility scan (P1.06). For every story, axe-core runs against
 * the rendered page in the light theme and again after switching the
 * `data-theme` attribute to dark. Each story's violations are written to
 * `a11y-results/<story id>.json`; `scripts/a11y.mjs` compares them with the
 * committed baseline (`a11y-baseline.json`).
 *
 * A story may switch off a rule with `parameters.a11y.config.rules`
 * (`[{ id, enabled: false }]`), exempt only some elements from it with a
 * narrower `selector` (`[{ id, selector }]`), or skip the scan with `parameters.a11y.disable`,
 * each with a comment giving the reason.
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const THEMES = ["light", "dark"] as const;
const RESULTS_DIR = path.resolve(process.cwd(), "a11y-results");

export interface StoryViolation {
  theme: (typeof THEMES)[number];
  rule: string;
  impact: string | null;
  help: string;
  targets: string[];
}

const config: TestRunnerConfig = {
  async preVisit(page) {
    await injectAxe(page);
    // A worker reuses one page, so the pointer stays wherever the previous story
    // left it. Park it in the bottom-right corner before this story renders:
    // moving it after render can fire mouseenter/mouseleave and start JS-driven
    // hover animations (FileUploadDropzone) that CSS overrides cannot stop.
    const viewport = page.viewportSize();
    if (viewport) await page.mouse.move(viewport.width - 1, viewport.height - 1);
  },
  async postVisit(page, context) {
    const storyContext = await getStoryContext(page, context);
    const a11y = storyContext.parameters?.a11y ?? {};
    const violations: StoryViolation[] = [];

    if (!a11y.disable) {
      // Contrast is read from computed colors. Theme switches start color
      // transitions and some components fade in on mount, so a scan could catch
      // colors mid-way and report different results run to run. Finish every
      // transition and animation instantly, and wait for web fonts.
      await page.addStyleTag({
        content:
          "*, *::before, *::after { transition-duration: 0s !important; transition-delay: 0s !important; animation-duration: 0s !important; animation-delay: 0s !important; }"
      });
      await page.evaluate(() => document.fonts.ready.then(() => null));
      await configureAxe(page, { rules: a11y.config?.rules ?? [] });
      for (const theme of THEMES) {
        await page.evaluate(
          (value) => document.documentElement.setAttribute("data-theme", value),
          theme
        );
        // Let style recalculation settle (two frames), then jump every finite
        // animation to its end state. This covers Web Animations API animations
        // (motion.dev, used by FileUploadDropzone), which the CSS override above
        // cannot reach. Infinite animations cannot be finished and are left alone.
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)))
            )
        );
        await page.evaluate(() => {
          for (const animation of document.getAnimations()) {
            try {
              animation.finish();
            } catch {
              // Infinite animation: keep it running.
            }
          }
        });
        const results = await getViolations(page, undefined, {
          runOnly: { type: "tag", values: WCAG_TAGS }
        });
        for (const result of results) {
          violations.push({
            theme,
            rule: result.id,
            impact: result.impact ?? null,
            help: result.help,
            targets: result.nodes.map((node) => node.target.join(" "))
          });
        }
      }
    }

    mkdirSync(RESULTS_DIR, { recursive: true });
    writeFileSync(
      path.join(RESULTS_DIR, `${context.id}.json`),
      `${JSON.stringify({ id: context.id, title: context.title, name: context.name, skipped: Boolean(a11y.disable), violations }, null, 2)}\n`
    );
  }
};

export default config;
