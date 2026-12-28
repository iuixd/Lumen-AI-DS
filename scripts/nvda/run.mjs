/**
 * Weekly NVDA check (P1.09): checks what NVDA says on the published Storybook.
 * Runs only on a temporary GitHub machine, because it takes over the keyboard
 * and changes system settings. See .github/workflows/nvda.yml.
 */
import { appendFileSync } from "node:fs";
import { nvda, WindowsKeyCodes, WindowsModifiers } from "@guidepup/guidepup";
import { chromium } from "playwright-core";
import { githubError } from "../github.mjs";
import { faults, scenarios } from "./scenarios.mjs";

if (!process.env.GITHUB_ACTIONS) throw new Error("Run this only on GitHub, not on your computer.");

const ROUNDS = 3;
/** One bad round can be the machine. A real problem shows in every round. */
const NEEDED = 2;
const STORYBOOK = "https://iuixd.github.io/Lumen-AI-DS";
const SPEECH = { capture: true, captureOptions: { initialTimeout: 3000 } };
const SWITCH = { keyCode: [WindowsKeyCodes.Escape], modifiers: [WindowsModifiers.Alt] };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** NVDA reads the window in front, so Chrome must be there. */
async function bringChromeToFront(page) {
  const titles = [];
  for (let attempt = 0; attempt < 10; attempt++) {
    await page.bringToFront();
    await nvda.perform(nvda.keyboardCommands.reportTitle, SPEECH);
    const title = await nvda.lastSpokenPhrase();
    titles.push(title);
    if (/chrome/i.test(title)) return;
    await nvda.perform(SWITCH, { capture: false });
    await wait(500);
  }
  throw new Error(`Chrome is not in front. NVDA read these titles: ${titles.join(" | ")}`);
}

async function runScenario(browser, scenario, fault) {
  const context = await browser.newContext({ viewport: null, reducedMotion: "reduce" });
  const page = await context.newPage();
  const spoken = [];
  try {
    await page.goto(`${STORYBOOK}/iframe.html?id=${scenario.story}&viewMode=story`);
    await page.locator("body.sb-show-main").waitFor();
    await page.locator(scenario.ready).first().waitFor();
    if (fault) await page.evaluate(fault.apply);
    await bringChromeToFront(page);
    // Start at the top of the page, before the first control.
    await page.locator("body").click({ position: { x: 2, y: 2 } });
    await wait(500);
    for (const step of scenario.steps) {
      await nvda.clearSpokenPhraseLog();
      await nvda.press(step.press, SPEECH);
      const phrases = await nvda.spokenPhraseLog();
      const focus = await page.evaluate(() => {
        const element = document.activeElement;
        return (
          element?.getAttribute("aria-label") || element?.textContent?.trim().slice(0, 40) || ""
        );
      });
      const text = phrases.join(" / ");
      const problems = (step.says ?? []).filter((part) => !part.test(text)).map(String);
      if (step.focus && focus !== step.focus) problems.push(`focus is on "${focus}"`);
      spoken.push({ step: step.press, text, problems });
    }
  } catch (error) {
    spoken.push({ step: "error", text: String(error), problems: ["did not finish"] });
  } finally {
    await context.close();
  }
  return spoken;
}

const checks = [
  ...scenarios.map((scenario) => ({ name: scenario.name, scenario, runs: [] })),
  ...faults.map((fault) => ({
    name: fault.name,
    scenario: scenarios.find(({ name }) => name === fault.scenario),
    fault,
    runs: []
  }))
];

for (let round = 1; round <= ROUNDS; round++) {
  // Everything starts again each round, as it would in a separate run.
  let browser;
  try {
    await nvda.start();
    browser = await chromium.launch({
      channel: "chrome",
      headless: false,
      args: ["--start-maximized"]
    });
    console.log(`Round ${round}: NVDA ${nvda.version}, Chrome ${browser.version()}`);
    for (const { scenario, fault, runs } of checks) {
      const spoken = await runScenario(browser, scenario, fault);
      const finished = spoken.every(({ step }) => step !== "error");
      const hasProblem = spoken.some(({ problems }) => problems.length > 0);
      runs.push({
        // A planted fault is right when it is noticed, not when the run broke.
        right: finished && hasProblem === Boolean(fault),
        text: spoken
          .map(({ step, text, problems }) =>
            [
              `${step}: "${text}"`,
              ...problems.map((problem) => `   not as expected: ${problem}`)
            ].join("\n")
          )
          .join("\n")
      });
    }
  } catch (error) {
    // The checks that this round did not reach count as not right.
    console.log(githubError(`NVDA round ${round} did not finish`, String(error)));
  } finally {
    await browser?.close();
    await nvda.stop().catch(() => {});
  }
}

const summary = [];
for (const { name, fault, runs } of checks) {
  const right = runs.filter((run) => run.right).length;
  const result = `${name}: ${fault ? "caught" : "right"} in ${right} of ${ROUNDS} rounds`;
  const text = [...new Set(runs.map((run) => run.text))].join("\n\n");
  summary.push(`### ${result}\n\n\`\`\`text\n${text}\n\`\`\`\n`);
  console.log(`${result}\n${text}\n`);
  if (right < NEEDED) {
    console.log(githubError(result, text || "No round reached this check."));
    process.exitCode = 1;
  }
}
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join("\n"));
