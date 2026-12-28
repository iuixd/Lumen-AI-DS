/**
 * NVDA trial (P1.09, Stage 3). Records what NVDA says on the published
 * Storybook. Runs only on a temporary GitHub machine: it takes over the
 * keyboard and changes system settings.
 *
 *   node run.mjs --rounds 5            normal run
 *   node run.mjs --rounds 1 --faults   breaks each component on purpose
 */
import { appendFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { nvda, WindowsKeyCodes, WindowsModifiers } from "@guidepup/guidepup";
import { chromium } from "playwright-core";
import { faults, scenarios } from "./scenarios.mjs";

if (!process.env.GITHUB_ACTIONS) throw new Error("Run this only on GitHub, not on your computer.");

const { values: args } = parseArgs({
  options: {
    rounds: { type: "string", default: "1" },
    faults: { type: "boolean", default: false }
  }
});
const STORYBOOK = "https://iuixd.github.io/Lumen-AI-DS";
const SPEECH = { capture: true, captureOptions: { initialTimeout: 3000 } };
const SWITCH = { keyCode: [WindowsKeyCodes.Escape], modifiers: [WindowsModifiers.Alt] };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** GitHub shows these on the run page, where they can be read without its log. */
function note(kind, title, text) {
  const data = text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
  console.log(`::${kind} title=${title}::${data}`);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${title}\n\n\`\`\`\n${text}\n\`\`\`\n`);
}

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
      if (step.press) await nvda.press(step.press, SPEECH);
      else await nvda.perform(nvda.keyboardCommands[step.command], SPEECH);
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
      spoken.push({ step: step.press ?? step.command, text, problems });
    }
  } catch (error) {
    spoken.push({ step: "error", text: String(error), problems: ["did not finish"] });
  } finally {
    await context.close();
  }
  return spoken;
}

const rounds = Number(args.rounds);
const results = new Map();
for (let round = 1; round <= rounds; round++) {
  // Everything starts again each round, as it would in a separate run.
  let browser;
  try {
    const started = Date.now();
    await nvda.start();
    browser = await chromium.launch({
      channel: "chrome",
      headless: false,
      args: ["--start-maximized"]
    });
    console.log(
      `Round ${round}: NVDA and Chrome ${browser.version()} started in ${Date.now() - started} ms`
    );
    const list = args.faults
      ? faults.map((fault) => [
          fault.name,
          scenarios.find(({ name }) => name === fault.scenario),
          fault
        ])
      : scenarios.map((scenario) => [scenario.name, scenario]);
    for (const [name, scenario, fault] of list) {
      const spoken = await runScenario(browser, scenario, fault);
      const lines = spoken.map(({ step, text, problems }) =>
        [`${step}: "${text}"`, ...problems.map((problem) => `   PROBLEM ${problem}`)].join("\n")
      );
      if (!results.has(name)) results.set(name, []);
      results.get(name).push(lines.join("\n"));
    }
  } catch (error) {
    if (!results.has("Start")) results.set("Start", []);
    results.get("Start").push(`Round ${round}: PROBLEM ${error} ${error.cause ?? ""}`);
  } finally {
    await browser?.close();
    await nvda.stop().catch(() => {});
  }
}

let failed = 0;
for (const [name, runs] of results) {
  const counts = new Map();
  for (const run of runs) counts.set(run, (counts.get(run) ?? 0) + 1);
  const bad = runs.filter((run) => run.includes("PROBLEM")).length;
  if (args.faults ? bad < runs.length : bad > 0) failed++;
  note(
    "notice",
    `${name}: ${runs.length - bad} of ${runs.length} right, ${counts.size} version(s)`,
    [...counts].map(([run, count]) => `[${count}x]\n${run}`).join("\n\n")
  );
}
note("notice", "NVDA", `${nvda.version}, ${rounds} rounds, ${failed} not as expected`);
process.exitCode = failed || results.has("Start") ? 1 : 0;
