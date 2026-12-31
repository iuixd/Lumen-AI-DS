#!/usr/bin/env node
/**
 * Sidebar accordion check, for .storybook/sidebar-accordion.ts.
 *
 *   pnpm test:sidebar                  test storybook-static/
 *   pnpm test:sidebar --static <dir>   test another built Storybook
 *   pnpm test:sidebar --url <address>  test a running Storybook
 *
 * Needs a built Storybook (`pnpm build-storybook`) and Playwright's Chromium.
 * The accordion depends on Storybook's sidebar rows, so run this after every
 * Storybook upgrade. A failure can mean that Storybook changed them.
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { githubError } from "../../../scripts/github.mjs";
import { serve } from "./visual/capture.mjs";

const { values: args } = parseArgs({
  // pnpm passes a "--" separator on to the script.
  args: process.argv.slice(2).filter((arg) => arg !== "--"),
  options: { static: { type: "string" }, url: { type: "string" } }
});
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const staticDir = path.resolve(args.static ?? path.join(root, "storybook-static"));

const CONTEXT_MENU = "/docs/composite-contextmenu--docs";
const BUTTON_VARIANTS = "/story/primitives-button--variants";
const INTRODUCTION = "/docs/introduction--docs";
const HIDDEN_PAGE = "/story/governance-conformance-dashboard--overview";
const TREE = "#storybook-explorer-tree";
const NOTE = "Contains current page";

/** What the sidebar shows, as a person or a screen reader gets it. */
const read = (page) =>
  page.evaluate((selector) => {
    const tree = document.querySelector(selector);
    const rows = [...tree.querySelectorAll("[data-item-id]")];
    const name = (row) => (row.querySelector("button, a")?.textContent ?? "").trim();
    const open = rows.filter((row) => row.querySelector('button[aria-expanded="true"]'));
    const describes = (row) => {
      const id = row.querySelector("button")?.getAttribute("aria-describedby");
      return id && document.getElementById(id)?.textContent;
    };
    return {
      groups: open.filter((row) => row.dataset.nodetype === "root").map(name),
      components: open.filter((row) => row.dataset.nodetype !== "root").map(name),
      selected: rows.filter((row) => row.dataset.selected === "true").map(name),
      marked: rows.filter(describes).map((row) => `${name(row)}: ${describes(row)}`),
      moving:
        rows.some((row) => row.getAnimations().length > 0) || Boolean(tree.querySelector("[inert]"))
    };
  }, TREE);

/** Waits until the sidebar shows this and nothing moves. */
async function expectSidebar(page, expected, message) {
  const wanted = { marked: [], moving: false, ...expected };
  let seen;
  for (let tries = 0; tries < 100; tries += 1) {
    seen = await read(page).catch(() => undefined);
    try {
      assert.deepEqual(seen, wanted);
      return;
    } catch {
      await page.waitForTimeout(50);
    }
  }
  assert.deepEqual(seen, wanted, message);
}

const heading = (page, name) =>
  page.locator(`${TREE} button[aria-expanded]`, { hasText: new RegExp(`^${name}$`) });
const inMenus = { groups: ["Menus and overlays"], components: ["ContextMenu"], selected: ["Docs"] };
const inButton = { groups: ["Actions"], components: ["Button"], selected: ["Variants"] };
const onIntroduction = { groups: [], components: [], selected: ["Introduction"] };
/**
 * Runs in the page before Storybook. It keeps every sidebar animation from its start.
 * Looking for them later is not enough: on a slow computer a short one can end before
 * the next frame. Rows that leave again before they are drawn do not count. With
 * `holdAnimations`, each animation stops at its start.
 */
function recordAnimations() {
  window.sidebarAnimations = [];
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...options) {
    const animation = animate.apply(this, options);
    if (animation.id === "lumen-sidebar") {
      let checked = false;
      const check = () => {
        if (checked) return;
        checked = true;
        if (this.isConnected) window.sidebarAnimations.push(animation);
      };
      // Whichever comes first after the current task. The animation can end before both
      // others, and the sidebar removes the rows right after that.
      setTimeout(check);
      requestAnimationFrame(check);
      animation.finished.then(check, () => {});
      if (window.holdAnimations) animation.pause();
    }
    return animation;
  };
}

/** Opens groups one after another. Each open one closes, and each one animates. */
async function expectAccordion(page, closed) {
  await expectSidebar(page, closed);
  for (const name of ["Actions", "Layout", "Patterns"]) {
    await heading(page, name).evaluate((button) => {
      window.sidebarAnimations = [];
      button.click();
    });
    await expectSidebar(page, { ...closed, groups: [name] });
    const animations = await page.evaluate(() => window.sidebarAnimations.length);
    assert.ok(animations > 0, `${name} opened without an animation`);
  }
  await heading(page, "Patterns").click();
  await expectSidebar(page, closed);
}

/** Changes the page from inside it, as a link in a docs page does. */
async function goTo(page, id) {
  // The sidebar can be ready before the preview is on the page.
  const iframe = await page.waitForSelector("#storybook-preview-iframe", { state: "attached" });
  const preview = await iframe.contentFrame();
  await preview.waitForFunction(() => window.__STORYBOOK_PREVIEW__?.currentRender);
  await preview.evaluate(
    (storyId) => window.__STORYBOOK_ADDONS_CHANNEL__.emit("selectStory", { storyId }),
    id
  );
  // Fails here when Storybook did not change the page, and later when the page
  // changed but the sidebar did not follow it.
  await page
    .waitForURL((url) => url.searchParams.get("path")?.endsWith(`/${id}`), { timeout: 15_000 })
    .catch(() => assert.fail(`Storybook did not open ${id}. The address is still ${page.url()}`));
}

const tests = {
  "lists Docs first in every component": async ({ open }) => {
    const page = await open(INTRODUCTION);
    const wrong = await page.evaluate(async () => {
      const { entries } = await (await fetch("./index.json")).json();
      const seen = new Set();
      const late = [];
      for (const { title, type } of Object.values(entries)) {
        if (type === "docs" && seen.has(title)) late.push(title);
        seen.add(title);
      }
      return late;
    });
    assert.deepEqual(wrong, [], "Docs is below a story");
  },

  "opens only the branch of the page in the address": async ({ open }) => {
    await expectSidebar(await open(CONTEXT_MENU), inMenus);
    await expectSidebar(await open(BUTTON_VARIANTS), inButton);
    await expectSidebar(await open(INTRODUCTION), onIntroduction);
  },

  "never shows another open group while it loads": async ({ open }) => {
    const page = await open(CONTEXT_MENU, () => {
      window.seenGroups = new Set();
      const look = () => {
        for (const row of document.querySelectorAll('[data-nodetype="root"]')) {
          if (row.querySelector('[aria-expanded="true"]'))
            window.seenGroups.add(row.dataset.itemId);
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await expectSidebar(page, inMenus);
    assert.deepEqual(await page.evaluate(() => [...window.seenGroups]), ["menus-and-overlays"]);
    assert.equal(await page.evaluate(() => window.sidebarAnimations.length), 0);
  },

  "opens another group without changing the page, then follows the next page": async ({ open }) => {
    const page = await open(CONTEXT_MENU);
    await expectSidebar(page, inMenus);
    await heading(page, "Actions").click();
    const browsing = { groups: ["Actions"], components: [], selected: [] };
    await expectSidebar(page, { ...browsing, marked: [`Menus and overlays: ${NOTE}`] });
    assert.match(page.url(), /composite-contextmenu--docs/);
    await goTo(page, "primitives-button--variants");
    await expectSidebar(page, inButton);
    await goTo(page, "introduction--docs");
    await expectSidebar(page, onIntroduction);
  },

  "opens Introduction at the home address": async ({ open }) => {
    const page = await open("/");
    // Here the preview chooses the page, so the sidebar knows it only after that.
    const preview = page.frameLocator("#storybook-preview-iframe");
    await preview.getByRole("heading", { level: 1, name: "Lumen AI Design System" }).waitFor();
    await expectSidebar(page, onIntroduction);
    assert.match(page.url(), /path=\/docs\/introduction--docs/);
    await expectAccordion(page, onIntroduction);
  },

  "opens one group at a time, with an animation, on a page that is not in the sidebar": async ({
    open
  }) => {
    const page = await open(HIDDEN_PAGE);
    await expectAccordion(page, { groups: [], components: [], selected: [] });
  },

  "opens past the full height and settles, and closes without a bounce": async ({ open }) => {
    const page = await open(INTRODUCTION);
    await expectSidebar(page, onIntroduction);
    // Steps through the animation instead of watching it, so slow frames change nothing.
    const heights = async () => {
      await heading(page, "Actions").evaluate((button) => {
        window.sidebarAnimations = [];
        window.holdAnimations = true;
        button.click();
      });
      await page.waitForFunction(() => window.sidebarAnimations.length > 0);
      return page.evaluate((selector) => {
        const row = document.querySelector(`${selector} [data-parent-id="actions"]`);
        const animation = window.sidebarAnimations.find(({ effect }) => effect.target === row);
        const { duration } = animation.effect.getTiming();
        const seen = [];
        for (let step = 0; step < 100; step += 1) {
          animation.currentTime = (duration * step) / 100;
          seen.push(row.getBoundingClientRect().height);
        }
        window.holdAnimations = false;
        window.sidebarAnimations.forEach((held) => held.finish());
        return seen;
      }, TREE);
    };
    const opening = await heights();
    await expectSidebar(page, { ...onIntroduction, groups: ["Actions"] });
    const row = page.locator(`${TREE} [data-parent-id="actions"]`).first();
    const { height: full } = await row.boundingBox();
    assert.ok(Math.max(...opening) > full + 1, `no bounce above ${full}px`);
    assert.ok(Math.max(...(await heights())) <= full + 0.5, "the closing rows bounced");
  },

  "closes the open group and component when they are clicked": async ({ open }) => {
    const page = await open(BUTTON_VARIANTS);
    await expectSidebar(page, inButton);
    await heading(page, "Button").click();
    const closed = { groups: ["Actions"], components: [], selected: [] };
    await expectSidebar(page, { ...closed, marked: [`Button: ${NOTE}`] });
    assert.match(page.url(), /primitives-button--variants/);
    await heading(page, "Actions").click();
    await expectSidebar(page, { ...closed, groups: [], marked: [`Actions: ${NOTE}`] });
  },

  "opens one component at a time": async ({ open }) => {
    const page = await open(BUTTON_VARIANTS);
    await expectSidebar(page, inButton);
    await heading(page, "IconButton").click();
    await expectSidebar(page, {
      groups: ["Actions"],
      components: ["IconButton"],
      selected: ["Docs"]
    });
  },

  "follows back, forward, and reload": async ({ open }) => {
    const page = await open(CONTEXT_MENU);
    await expectSidebar(page, inMenus);
    await goTo(page, "primitives-button--variants");
    await expectSidebar(page, inButton);
    await page.goBack();
    await expectSidebar(page, inMenus);
    await page.goForward();
    await expectSidebar(page, inButton);
    await page.reload();
    await expectSidebar(page, inButton);
  },

  // Storybook goes back to the page before when its settings arrive right after a
  // page change. See .storybook/keep-page.ts.
  "stays on the new page when Storybook's settings arrive late": async ({ open }) => {
    const page = await open(CONTEXT_MENU, () => {
      const push = window.history.pushState;
      window.history.pushState = function (...change) {
        push.apply(this, change);
        window.lateSettings = (window.lateSettings ?? 0) + 1;
        const settings = { theme: "dark" };
        const args = [
          { globals: settings, userGlobals: settings, storyGlobals: {}, initialGlobals: {} }
        ];
        queueMicrotask(() =>
          window.__STORYBOOK_ADDONS_CHANNEL__.handleEvent({
            type: "globalsUpdated",
            source: window.location.origin,
            args
          })
        );
      };
    });
    await expectSidebar(page, inMenus);
    await goTo(page, "primitives-button--variants");
    await expectSidebar(page, inButton);
    assert.ok(await page.evaluate(() => window.lateSettings), "the settings did not arrive late");
    // Back leads to the page before, so the guard adds nothing to the history.
    await page.goBack();
    await expectSidebar(page, inMenus);
  },

  "only moves the highlight inside the open branch": async ({ open }) => {
    const page = await open(BUTTON_VARIANTS);
    await expectSidebar(page, inButton);
    await page.evaluate(() => (window.sidebarAnimations = []));
    await page.locator(TREE).getByRole("link", { name: "Sizes" }).click();
    await expectSidebar(page, { ...inButton, selected: ["Sizes"] });
    assert.equal(await page.evaluate(() => window.sidebarAnimations.length), 0);
  },

  "highlights the open page, not the component that closes": async ({ open }) => {
    const page = await open(BUTTON_VARIANTS);
    await expectSidebar(page, inButton);
    const expectHighlight = (id) =>
      page
        .waitForFunction(
          ([selector, pattern]) =>
            new RegExp(pattern).test(document.querySelector(selector).dataset.highlightedItemId),
          [TREE, id.source],
          { timeout: 5000 }
        )
        .catch(() => assert.fail(`the highlight is not on ${id}`));
    await heading(page, "ButtonGroup").click();
    await expectSidebar(page, { ...inButton, components: ["ButtonGroup"], selected: ["Docs"] });
    await expectHighlight(/buttongroup--docs$/);
    // The arrow keys go on from the open page.
    await page.keyboard.press("ArrowDown");
    await expectHighlight(/buttongroup--(?!docs)/);
  },

  "filters by tag, shows every match, and goes back to the page's branch": async ({ open }) => {
    const page = await open(BUTTON_VARIANTS);
    await expectSidebar(page, inButton);
    await page.getByTitle("Tag filters").click();
    await page.locator("#tag-Error").click();
    const stories = page.locator(`${TREE} [data-nodetype="story"]`);
    await page.locator(TREE).getByText("Sign In Error").waitFor();
    // Storybook lists every story for a moment before the filter applies.
    let names;
    let others;
    for (let tries = 0; tries < 100; tries += 1) {
      names = await stories.allTextContents();
      others = names.filter((name) => !/error|fail|invalid/i.test(name));
      if (others.length === 0) break;
      await page.waitForTimeout(50);
    }
    assert.deepEqual(others, [], "stories without the tag are still in the list");
    assert.ok(names.length > 5, `only ${names.length} stories`);

    await page.locator("#tag-Error").click();
    await expectSidebar(page, inButton);
  },

  "leaves a search alone, and shows the page's branch after it": async ({ open }) => {
    const page = await open(CONTEXT_MENU);
    await expectSidebar(page, inMenus);
    await heading(page, "ContextMenu").click();
    await heading(page, "Actions").click();
    const search = page.locator("#storybook-explorer-searchfield");
    await search.fill("tooltip");
    // The tree is still on the page, hidden, and has rows with the same names.
    const found = (name) =>
      page.locator("#storybook-explorer-menu").getByText(name).filter({ visible: true }).first();
    await found("Tooltip").waitFor();
    await search.fill("");
    await search.press("Escape");
    await expectSidebar(page, inMenus);
    await search.fill("IconButton");
    await found("IconButton").click();
    await expectSidebar(page, {
      groups: ["Actions"],
      components: ["IconButton"],
      selected: ["Docs"]
    });
  },

  "settles after fast clicks": async ({ open }) => {
    const page = await open(CONTEXT_MENU);
    await expectSidebar(page, inMenus);
    for (const name of ["Actions", "Forms", "Feedback", "Actions", "Layout", "Forms"]) {
      await heading(page, name).evaluate((button) => button.click());
      await page.waitForTimeout(40);
    }
    await expectSidebar(page, {
      groups: ["Forms"],
      components: [],
      selected: [],
      marked: [`Menus and overlays: ${NOTE}`]
    });
    // Closing and opening the same group again while it still closes.
    await heading(page, "Forms").evaluate((button) => button.click());
    await page.waitForTimeout(40);
    await heading(page, "Forms").evaluate((button) => button.click());
    await expectSidebar(page, {
      groups: ["Forms"],
      components: [],
      selected: [],
      marked: [`Menus and overlays: ${NOTE}`]
    });
  },

  "starts expand and collapse together, and keeps the clicked heading in place": async ({
    open
  }) => {
    // Short enough to scroll, so the sidebar can keep the heading in place.
    const page = await open(BUTTON_VARIANTS, undefined, { viewport: { width: 1280, height: 420 } });
    await expectSidebar(page, inButton);
    const { starts, jump } = await page.evaluate(async (selector) => {
      const button = [...document.querySelectorAll(`${selector} button[aria-expanded]`)].find(
        ({ textContent }) => textContent === "Patterns"
      );
      button.scrollIntoView({ block: "center" });
      await new Promise(requestAnimationFrame);
      const top = button.getBoundingClientRect().top;
      let jump = 0;
      window.sidebarAnimations = [];
      button.click();
      const began = performance.now();
      const moving = () =>
        !window.sidebarAnimations.length ||
        window.sidebarAnimations.some(({ playState }) => playState !== "finished");
      while (moving() && performance.now() - began < 10_000) {
        await new Promise(requestAnimationFrame);
        // After every other callback of this frame, so this is what a person sees.
        await new Promise((resolve) => setTimeout(resolve));
        jump = Math.max(jump, Math.abs(button.getBoundingClientRect().top - top));
      }
      const starts = {};
      for (const { effect, startTime } of window.sidebarAnimations) {
        (starts[effect.getTiming().duration] ??= new Set()).add(startTime);
      }
      return { starts: Object.values(starts).map((times) => [...times]), jump };
    }, TREE);
    assert.equal(starts.length, 2, "an expand and a collapse animation");
    assert.equal(new Set(starts.flat()).size, 1, `started at ${JSON.stringify(starts)}`);
    assert.ok(jump <= 2, `the heading moved ${jump}px`);
  },

  "moves focus to the heading when its branch closes, and not otherwise": async ({ open }) => {
    const page = await open(BUTTON_VARIANTS);
    await expectSidebar(page, inButton);
    const focused = () => page.evaluate(() => document.activeElement.textContent.trim());
    await page.locator(`${TREE} [data-selected="true"] a`).first().focus();
    await heading(page, "Forms").evaluate((button) => button.click());
    await expectSidebar(page, {
      groups: ["Forms"],
      components: [],
      selected: [],
      marked: [`Actions: ${NOTE}`]
    });
    assert.equal(await focused(), "Actions");
    // The search field hides the groups, so focus a group that does not change.
    await heading(page, "Layout").focus();
    await goTo(page, "composite-contextmenu--docs");
    await expectSidebar(page, inMenus);
    assert.equal(await focused(), "Layout");
  },

  "works with the keyboard": async ({ open }) => {
    const page = await open(CONTEXT_MENU);
    await expectSidebar(page, inMenus);
    await heading(page, "Actions").focus();
    await page.keyboard.press("Enter");
    const browsing = { groups: ["Actions"], components: [], selected: [] };
    await expectSidebar(page, { ...browsing, marked: [`Menus and overlays: ${NOTE}`] });
    await page.keyboard.press("Space");
    await expectSidebar(page, { ...browsing, groups: [], marked: [`Menus and overlays: ${NOTE}`] });
  },

  "does not animate with reduced motion": async ({ open }) => {
    const page = await open(CONTEXT_MENU, undefined, { reducedMotion: "reduce" });
    await expectSidebar(page, inMenus);
    await heading(page, "Actions").evaluate((button) => button.click());
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.deepEqual((await read(page)).groups, ["Actions"]);
    assert.equal((await read(page)).moving, false);
  },

  "scrolls to the open page's row": async ({ open }) => {
    const page = await open(INTRODUCTION, undefined, { viewport: { width: 1280, height: 420 } });
    await expectSidebar(page, onIntroduction);
    await goTo(page, "patterns-settingspage--docs");
    await expectSidebar(page, {
      groups: ["Patterns"],
      components: ["SettingsPage"],
      selected: ["Docs"]
    });
    // The sidebar scrolls in the frame after the last animation.
    await page
      .waitForFunction(
        (selector) => {
          const row = document.querySelector(`${selector} [data-selected="true"]`);
          const { top, bottom } = row.getBoundingClientRect();
          return top >= 0 && bottom <= window.innerHeight;
        },
        TREE,
        { timeout: 5000 }
      )
      .catch(() => assert.fail("the open page's row is not in view"));
  },

  "works in the phone menu": async ({ open }) => {
    const page = await open(CONTEXT_MENU, undefined, { viewport: { width: 390, height: 800 } });
    const menu = page.getByTitle("Open navigation menu");
    await menu.getByText(/ContextMenu\/Docs$/).waitFor();
    await menu.click();
    await expectSidebar(page, inMenus);
    await heading(page, "Actions").click();
    await heading(page, "Button").click();
    await page.locator(TREE).getByRole("link", { name: "Variants" }).click();
    await page.locator(TREE).waitFor({ state: "detached" });
    await menu.click();
    await expectSidebar(page, inButton);
  }
};

const server = args.url ? undefined : await serve(staticDir);
const base = args.url ?? `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const failures = [];
const queue = Object.entries(tests);

async function run([name, test]) {
  const contexts = [];
  const errors = [];
  const open = async (address, init, options = {}) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      ...options
    });
    contexts.push(context);
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.addInitScript(recordAnimations);
    if (init) await page.addInitScript(init);
    await page.goto(`${base}?path=${address}`);
    return page;
  };
  try {
    await test({ open });
    assert.deepEqual(errors, [], "errors in the console");
    console.log(`pass     ${name}`);
  } catch (error) {
    failures.push(name);
    console.log(`FAIL     ${name}\n${error.message}`);
    if (process.env.GITHUB_ACTIONS) console.log(githubError("Sidebar check", name));
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
}
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await run(next);
  })
);
await browser.close();
server?.close();

const total = Object.keys(tests).length;
console.log(
  `\nSidebar check ${failures.length ? "failed" : "passed"}: ${total - failures.length} of ${total} pass.`
);
process.exitCode = failures.length ? 1 : 0;
