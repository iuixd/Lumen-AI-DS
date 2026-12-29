/** What a user does with each kind of component, using only the keyboard. */
import { getViolations, injectAxe } from "axe-playwright";
import { focusChange, focused, picture, press, settle, tree } from "./page.mjs";
import { isFocusVisible, unexpectedControls } from "./rules.mjs";
import { widgets } from "./widgets.mjs";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
export const enabled = (controls) => controls.filter(({ disabled }) => !disabled);
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const list = (names) =>
  names.map((name) => (name === "" ? "unnamed" : (name ?? "nothing"))).join(" > ");

/** Compares roles, names, and states with the accessibility tree. */
export function checkTree(nodes, controls, check) {
  const roles = new Set(controls.map(({ role }) => role));
  const actual = nodes.filter(({ role }) => roles.has(role));
  check(
    "sr-role",
    actual.length === controls.length,
    `expected ${controls.length} controls, found ${actual.length}`
  );
  for (const [index, { role, name, ...state }] of controls.entries()) {
    const node = actual[index];
    if (!node) continue;
    check("sr-role", node.role === role, `"${name}" has role ${node.role}, expected ${role}`);
    check("sr-name", node.name === name, `expected name "${name}", found "${node.name}"`);
    for (const [key, value] of Object.entries({ disabled: false, ...state }))
      check("sr-state", node[key] === value, `"${name}" ${key} is ${node[key]}, expected ${value}`);
  }
}

/** Nodes that only group or lay out others. They say nothing by themselves. */
const SILENT = new Set(["RootWebArea", "generic", "none", "InlineTextBox", "LineBreak"]);

/**
 * Compares what cannot be operated: `content` lists every node of its roles,
 * `text` the words a screen reader can reach, in order, `current` the item marked
 * as the current page, `hidden` roles that must not be exposed, and `silent` a
 * story that must expose nothing at all.
 */
export async function checkContent({ page }, nodes, expected, check) {
  const { controls, content = [], text, current, silent, hidden = [] } = expected;
  const extra = unexpectedControls(nodes, [...controls, ...content]);
  check(
    "sr-role",
    extra.length === 0,
    `unexpected controls: ${extra.map(({ role, name }) => `${role} "${name}"`).join(", ")}`
  );
  const roles = new Set(content.map(({ role }) => role));
  const actual = nodes.filter(({ role }) => roles.has(role));
  if (content.length)
    check(
      "sr-role",
      same(
        actual.map(({ role }) => role),
        content.map(({ role }) => role)
      ),
      `exposes ${list(actual.map(({ role }) => role))}; expected ${list(content.map(({ role }) => role))}`
    );
  for (const [index, { role, name, ...state }] of content.entries()) {
    const node = actual[index];
    if (!node) continue;
    if (name !== undefined)
      check("sr-name", node.name === name, `${role} is named "${node.name}", expected "${name}"`);
    for (const [key, value] of Object.entries(state))
      check(
        "sr-state",
        node[key] === value,
        `${role} "${node.name}" ${key} is ${node[key]}, expected ${value}`
      );
  }
  if (text) {
    const words = nodes
      .filter(({ role }) => role === "StaticText")
      .map(({ name }) => name.trim())
      .filter(Boolean);
    let from = 0;
    for (const item of text) {
      const at = words.indexOf(item, from);
      check("sr-name", at >= 0, `the text "${item}" is not exposed, or is out of order`);
      if (at >= 0) from = at + 1;
    }
  }
  if (current) {
    const marked = await page
      .locator('#storybook-root [aria-current="page"]')
      .evaluateAll((items) =>
        items.map((item) => item.getAttribute("aria-label") ?? item.textContent.trim())
      );
    check(
      "sr-state",
      same(marked, [current]),
      `current page: ${list(marked)}; expected ${current}`
    );
  }
  for (const { role } of nodes.filter((node) => hidden.includes(node.role)))
    check("sr-role", false, `a decorative ${role} is exposed`);
  if (silent) {
    const heard = nodes.filter(({ role }) => !SILENT.has(role));
    check(
      "sr-role",
      heard.length === 0,
      `decorative content is exposed: ${heard.map(({ role, name }) => `${role} "${name}"`).join(", ")}`
    );
  }
}

/** Compares each stop's picture with one where none of the stops has focus. */
export async function checkFocusVisible(helper, stops, unfocused, check) {
  for (const { name, box, ...focus } of stops) {
    if (!box) continue;
    const change = await focusChange(helper, unfocused, focus, box);
    check(
      "kbd-focus-visible",
      isFocusVisible({ ...change, ...box }),
      `"${name}" focus indicator is too weak: ${Math.round(change.pixels)} pixels reach 3:1, strongest ${change.contrast}:1`
    );
  }
}

/** Tabs through the story in both directions, from one edge to the other. */
export async function checkTabOrder({ page, cdp, helper }, names, check, indicator) {
  await page.locator("#before-story").focus();
  await settle(page);
  const unfocused = await picture(page, { area: null });
  const stops = [];
  // One press more than expected, so an extra stop or a trap is seen.
  for (let count = 0; count <= names.length; count++) {
    await press(page, "Tab");
    const name = await focused(page, cdp);
    if (name === "after-story") break;
    stops.push({ name, ...(await picture(page, { indicator })) });
  }
  const forward = stops.map(({ name }) => name);
  check("kbd-reach", same(forward, names), `Tab order: ${list(forward)}; expected ${list(names)}`);
  check(
    "kbd-no-trap",
    (await focused(page, cdp)) === "after-story",
    "Tab does not leave the story after the last control"
  );
  await checkFocusVisible(helper, stops, unfocused, check);

  await page.locator("#after-story").focus();
  const backward = [];
  for (let count = 0; count <= names.length; count++) {
    await press(page, "Shift+Tab");
    const name = await focused(page, cdp);
    if (name === "before-story") break;
    backward.unshift(name);
  }
  check(
    "kbd-reach",
    same(backward, names),
    `Shift+Tab order, reversed: ${list(backward)}; expected ${list(names)}`
  );
  check(
    "kbd-no-trap",
    (await focused(page, cdp)) === "before-story",
    "Shift+Tab does not leave the story before the first control"
  );
}

/** Moves focus from the start of the story to its nth control, with Tab only. */
export async function tabTo(page, index) {
  await page.locator("#before-story").focus();
  for (let count = 0; count <= index; count++) await press(page, "Tab");
}

/**
 * Like tabTo, but goes on from the last control when it still has focus, so a
 * story with many controls does not start again for every key.
 */
const lastStep = new WeakMap();
async function stepTo(page, index) {
  const last = lastStep.get(page);
  const kept =
    last &&
    index >= last.index &&
    (await last.element.evaluate((element) => element === document.activeElement));
  if (kept) for (let at = last.index; at < index; at++) await press(page, "Tab");
  else await tabTo(page, index);
  lastStep.set(page, {
    index,
    element: await page.evaluateHandle(() => document.activeElement)
  });
}

/**
 * The controls that Tab stops at, in order. `stops` lists their names when some
 * enabled ones are skipped (inside a menu or a tab list) or a disabled one is not.
 */
export function tabStops({ controls, stops }) {
  if (!stops) return enabled(controls);
  const left = [...controls];
  return stops.map((name) => {
    const at = left.findIndex((control) => control.name === name);
    return at < 0 ? { name } : left.splice(at, 1)[0];
  });
}

/** Keys that activate each role. A link does not react to Space. */
const ACTIVATE = { button: ["Enter", "Space"], link: ["Enter"] };

/**
 * `only` limits it to some controls. `isolated` stops each click before the page
 * reacts, for a story where one button changes the others.
 */
export async function operateButtons(
  { page, isolated },
  { controls, stops, menus = [], only = controls },
  check
) {
  await page.evaluate((alone) => {
    window.clicked = [];
    const record = (event) => {
      const link = event.target.closest("a[href]");
      // Stay on the story: only the activation is tested, not the address.
      if (link || alone) event.preventDefault();
      if (alone) event.stopImmediatePropagation();
      window.clicked.push(link ?? event.target.closest("button"));
    };
    window.addEventListener("click", record, alone);
  }, Boolean(isolated));
  // Only buttons and links: a field next to one is tested by operateFields.
  for (const [index, control] of tabStops({ controls, stops }).entries()) {
    const { role, name, disabled } = control;
    // A menu opens on the key press itself; see operateMenus.
    if (disabled || !only.includes(control) || menus.some(({ opener }) => opener === name))
      continue;
    for (const key of ACTIVATE[role] ?? []) {
      await stepTo(page, index);
      await page.evaluate(() => {
        window.clicked = [];
        window.expected = document.activeElement;
      });
      await press(page, key);
      const clicks = await page.evaluate(
        () => window.clicked.length === 1 && window.clicked[0] === window.expected
      );
      check("kbd-operate", clicks, `${key} does not activate "${name}" exactly once`);
    }
  }
}

export async function operateToggles({ page, cdp }, { controls, stops, fixed }, check) {
  if (fixed) return;
  for (const [index, { role, name, disabled, ...states }] of tabStops({
    controls,
    stops
  }).entries()) {
    // A toggle button is pressed, and is also activated with Enter.
    const state = role === "button" ? "pressed" : "checked";
    const before = states[state];
    if (before === undefined || role === "radio" || disabled) continue;
    await stepTo(page, index);
    const opposite = before === "true" ? "false" : "true";
    for (const key of role === "button" ? ["Space", "Enter"] : ["Space"])
      for (const expected of [opposite, before]) {
        await press(page, key);
        const node = (await tree(cdp)).find((item) => item.role === role && item.name === name);
        check(
          "kbd-operate",
          node?.[state] === expected,
          `${key} leaves "${name}" ${node?.[state]}, expected ${expected}`
        );
        check(
          "sr-state",
          node?.[state] === expected,
          `"${name}" is exposed as ${node?.[state]} after ${key}, expected ${expected}`
        );
      }
  }
}

async function operateDialog({ page, cdp, helper }, { controls, dialog }, check) {
  const opener = controls[0].name;
  const names = dialog.stops ?? dialog.controls.map(({ name }) => name);
  const isOpen = async () => (await tree(cdp)).some(({ role }) => role === "dialog");
  const open = async (key) => {
    await tabTo(page, 0);
    await press(page, key);
    const opened = await isOpen();
    check("kbd-operate", opened, `${key} on "${opener}" does not open the dialog`);
    return opened;
  };
  const closed = async (how) => {
    // Focus returns just after the dialog is removed. A drawer slides out first.
    let stillOpen = true;
    for (let wait = 0; stillOpen && wait < 40; wait++) {
      await page.waitForTimeout(50);
      stillOpen = await isOpen();
    }
    check("kbd-operate", !stillOpen, `${how} does not close the dialog`);
    if (stillOpen) return false;
    const target = await focused(page, cdp);
    check(
      "kbd-focus-return",
      target === opener,
      `after ${how}, focus is on ${target ?? "nothing"}, expected "${opener}"`
    );
    checkTree(await tree(cdp), controls, check);
    return true;
  };

  if (!(await open("Enter"))) return;
  const nodes = await tree(cdp);
  const node = nodes.find(({ role }) => role === "dialog");
  check("sr-name", node.name === dialog.name, `dialog name is "${node.name}"`);
  check(
    "sr-name",
    node.description === (dialog.description ?? ""),
    `dialog description is "${node.description}"`
  );
  // Everything behind an open dialog must be hidden, so only its controls remain.
  checkTree(nodes, dialog.controls, check);

  const first = await focused(page, cdp);
  check("kbd-reach", first === names[0], `focus starts on ${first}, expected "${names[0]}"`);
  const stops = [{ name: first, ...(await picture(page)) }];
  for (let count = 0; count < names.length; count++) {
    await press(page, "Tab");
    stops.push({ name: await focused(page, cdp), ...(await picture(page)) });
  }
  const forward = stops.map(({ name }) => name);
  const loop = [...names, names[0]];
  check(
    "kbd-reach",
    same(forward, loop),
    `Tab in dialog: ${list(forward)}; expected ${list(loop)}`
  );
  const held = await page.evaluateHandle(() => document.activeElement);
  await held.evaluate((element) => element.blur());
  await settle(page);
  const unfocused = await picture(page, { area: null });
  await held.evaluate((element) => element.focus());
  await checkFocusVisible(helper, stops.slice(0, -1), unfocused, check);
  const backward = [];
  for (let count = 0; count < names.length; count++) {
    await press(page, "Shift+Tab");
    backward.unshift(await focused(page, cdp));
  }
  check(
    "kbd-reach",
    same(backward, names),
    `Shift+Tab in dialog, reversed: ${list(backward)}; expected ${list(names)}`
  );

  await checkAxe(page, "dialog", check);

  await press(page, "Escape");
  const escaped = await closed("Escape");
  check("kbd-no-trap", escaped, "Escape does not release focus from the dialog");
  if (!escaped) return;
  for (const name of dialog.closedBy)
    for (const key of ["Enter", "Space"]) {
      if (!(await open(key))) return;
      for (let count = 0; count < names.indexOf(name); count++) await press(page, "Tab");
      await press(page, key);
      if (!(await closed(`${key} on "${name}"`))) return;
    }
}

/**
 * A story that is open from the start: checks what is inside, then closes it with
 * Escape, so the other checks can begin from the closed control.
 */
export async function closeFirst({ page, cdp }, { controls, menus, options }, check) {
  const nodes = await tree(cdp);
  const items = options ?? menus[0].items;
  const roles = new Set(items.map(({ role }) => role));
  checkTree(
    nodes.filter(({ role }) => roles.has(role)),
    items,
    check
  );
  await press(page, "Escape");
  await page.waitForTimeout(100);
  const target = await focused(page, cdp);
  const [{ name }] = controls;
  check("kbd-focus-return", target === name, `after Escape, focus is on ${target ?? "nothing"}`);
}

/**
 * `falseAlarms` lists selectors per axe rule. They are the ones the story scan
 * exempts as well; docs/accessibility.md explains each.
 *
 * axe on content that the story scan (`pnpm test:a11y`) sees only while closed. */
export async function checkAxe(page, what, check, falseAlarms = {}) {
  await injectAxe(page);
  const found = await getViolations(page, undefined, {
    runOnly: { type: "tag", values: WCAG_TAGS }
  });
  const violations = [];
  for (const { id, nodes } of found) {
    const real = [];
    for (const node of nodes) {
      const known = await page.evaluate(
        ([target, selector]) => document.querySelector(target)?.matches(selector),
        [
          node.target.join(" "),
          ["#before-story", "#after-story", ...(falseAlarms[id] ?? [])].join()
        ]
      );
      if (!known) real.push(node);
    }
    if (real.length) violations.push({ id, nodes: real });
  }
  check(
    "axe-open",
    violations.length === 0,
    `axe on the open ${what}: ${violations.map(({ id, nodes }) => `${id} (${nodes.map(({ target }) => target.join(" ")).join(", ")})`).join("; ")}`
  );
}

/** Compares the focused control with the same view after it loses focus. */
export async function checkFocusedNow({ page, helper }, name, check) {
  const focus = await picture(page);
  const held = await page.evaluateHandle(() => document.activeElement);
  await held.evaluate((element) => element.blur());
  await settle(page);
  const unfocused = await picture(page, { area: focus.box });
  await held.evaluate((element) => element.focus());
  await settle(page);
  await checkFocusVisible(helper, [{ name, ...focus }], unfocused, check);
}

/** Tab reaches the selected radio; the arrow keys move and select, and wrap around. */
async function operateRadios(session, { controls, group, stops }, check) {
  const { page, cdp } = session;
  const groups = (await tree(cdp)).filter(({ role }) => role === "radiogroup");
  check("sr-role", groups.length === 1, `expected 1 radiogroup, found ${groups.length}`);
  check(
    "sr-name",
    group ? groups[0]?.name === group : Boolean(groups[0]?.name),
    `the radio group's name is "${groups[0]?.name ?? ""}"${group ? `, expected "${group}"` : ""}`
  );
  const names = enabled(controls).map(({ name }) => name);
  await tabTo(page, 0);
  let at = names.indexOf(stops[0]);
  for (const [key, step] of [
    ...names.map(() => ["ArrowDown", 1]),
    ...names.map(() => ["ArrowUp", -1])
  ]) {
    await press(page, key);
    at = (at + step + names.length) % names.length;
    const target = await focused(page, cdp);
    check(
      "kbd-operate",
      target === names[at],
      `${key} moves to ${target ?? "nothing"}, expected "${names[at]}"`
    );
    const selected = (await tree(cdp))
      .filter(({ role, checked }) => role === "radio" && checked === "true")
      .map(({ name }) => name);
    check(
      "sr-state",
      same(selected, [names[at]]),
      `after ${key}, ${list(selected)} is selected, expected "${names[at]}"`
    );
    await checkFocusedNow(session, names[at], check);
  }
}

/** Radios that are not in one group: Space selects each one. */
async function operateSingleRadios({ page, cdp }, { controls }, check) {
  for (const [index, { name, checked }] of enabled(controls).entries()) {
    if (checked === "true") continue;
    await stepTo(page, index);
    await press(page, "Space");
    const node = (await tree(cdp)).find((item) => item.role === "radio" && item.focused);
    const selected = node?.name === name && node.checked === "true";
    check("kbd-operate", selected, `Space does not select "${name}"`);
    check("sr-state", selected, `"${name}" is not exposed as selected after Space`);
  }
}

/** One button shows and hides its content, and keeps focus. */
async function operateDisclosure({ page, cdp }, { controls, panel }, check) {
  const [{ name, expanded }] = controls;
  await tabTo(page, 0);
  for (const key of ["Enter", "Space"])
    for (const open of [!expanded, expanded]) {
      await press(page, key);
      const nodes = await tree(cdp);
      const node = nodes.find((item) => item.role === "button" && item.name === name);
      const shown = nodes.some((item) => item.role === "StaticText" && item.name === panel);
      check(
        "kbd-operate",
        shown === open,
        `${key} leaves the content ${shown ? "shown" : "hidden"}`
      );
      check(
        "sr-state",
        node?.expanded === open,
        `"${name}" expanded is ${node?.expanded} after ${key}, expected ${open}`
      );
      const target = await focused(page, cdp);
      check(
        "kbd-focus-return",
        target === name,
        `after ${key}, focus is on ${target ?? "nothing"}`
      );
    }
}

/** Buttons next to a field work, and so does the field. */
async function operateInputGroup(session, expected, check) {
  await operateButtons(session, expected, check);
  await operateFields(session, expected, check);
}

/** Typing reaches the field, and its new value is exposed. */
export async function operateFields({ page, cdp }, { controls, stops, multiline }, check) {
  for (const [index, { role, name }] of tabStops({ controls, stops }).entries()) {
    if (!["button", "textbox", "searchbox"].includes(role)) continue;
    await tabTo(page, index);
    if (role === "button") {
      if (await page.evaluate(() => document.activeElement.type !== "file")) continue;
      // A file input: the browser's own button must open the file picker.
      // Listen before the first key press: the browser needs a moment to start reporting.
      let opened = 0;
      page.on("filechooser", () => opened++);
      await page.waitForTimeout(200);
      for (const [count, key] of ["Enter", "Space"].entries()) {
        await tabTo(page, index);
        await press(page, key);
        for (let wait = 0; opened <= count && wait < 50; wait++) await page.waitForTimeout(100);
        check("kbd-operate", opened > count, `${key} on "${name}" does not open the file picker`);
      }
      continue;
    }
    await press(page, "ControlOrMeta+a");
    await page.keyboard.type("Lumen");
    if (multiline) await press(page, "Enter");
    await page.keyboard.type("test");
    await settle(page);
    const expected = multiline ? "Lumen\ntest" : "Lumentest";
    const value = await page.evaluate(() => document.activeElement.value);
    check("kbd-operate", value === expected, `typing in "${name}" gives ${JSON.stringify(value)}`);
    const node = (await tree(cdp)).find((item) => item.focused && item.role === role);
    check(
      "sr-state",
      node?.value === expected,
      `"${name}" exposes the value ${JSON.stringify(node?.value)} after typing`
    );
  }
}

/** Enter and Space open and close each section; arrows, Home, and End move between them. */
async function operateAccordion({ page, cdp }, { controls }, check) {
  const items = enabled(controls);
  const names = items.map(({ name }) => name);
  for (const [index, { name, expanded }] of items.entries()) {
    await tabTo(page, index);
    for (const [key, open] of [
      ["Enter", !expanded],
      ["Space", expanded]
    ]) {
      await press(page, key);
      const nodes = await tree(cdp);
      const node = nodes.find((item) => item.role === "button" && item.name === name);
      const region = nodes.some((item) => item.role === "region" && item.name === name);
      check("kbd-operate", node?.expanded === open, `${key} leaves "${name}" ${node?.expanded}`);
      check(
        "sr-state",
        node?.expanded === open && region === open,
        `after ${key}, "${name}" expanded is ${node?.expanded} and its content is ${region ? "" : "not "}exposed, expected ${open}`
      );
      const target = await focused(page, cdp);
      check(
        "kbd-focus-return",
        target === name,
        `after ${key}, focus is on ${target ?? "nothing"}`
      );
    }
  }
  await tabTo(page, 0);
  const last = names.length - 1;
  for (const [key, at] of [
    ["End", last],
    ["Home", 0],
    ["ArrowDown", Math.min(1, last)],
    ["ArrowUp", 0]
  ]) {
    await press(page, key);
    const target = await focused(page, cdp);
    check(
      "kbd-operate",
      target === names[at],
      `${key} moves to ${target}, expected "${names[at]}"`
    );
  }
}

/** Keyboard focus shows the tooltip, and Escape hides it without moving focus. */
async function operateTooltip({ page, cdp }, { controls, tooltip }, check) {
  const [{ name }] = controls;
  const shown = async () => (await tree(cdp)).find(({ role }) => role === "tooltip");
  await tabTo(page, 0);
  await page.waitForTimeout(100);
  const nodes = await tree(cdp);
  check("kbd-operate", await shown(), `focusing "${name}" does not show the tooltip`);
  check("sr-role", await shown(), "the tooltip has no tooltip role");
  const { description } = nodes.find((item) => item.role === "button" && item.name === name) ?? {};
  check("sr-name", description === tooltip, `"${name}" is described as "${description}"`);
  await checkAxe(page, "tooltip", check);
  await press(page, "Escape");
  await page.waitForTimeout(100);
  check("kbd-operate", !(await shown()), "Escape does not hide the tooltip");
  const target = await focused(page, cdp);
  check("kbd-focus-return", target === name, `after Escape, focus is on ${target ?? "nothing"}`);
  await tabTo(page, 0);
  await press(page, "Tab");
  await page.waitForTimeout(100);
  check("kbd-operate", !(await shown()), "the tooltip stays after focus leaves");
}

const DISMISS = "Dismiss notification";
/** A dismissed toast fades out before it is removed. Wait for that, however slow the machine. */
const toastsLeft = (page, count) =>
  page
    .waitForFunction(
      (expected) => document.querySelectorAll('[data-slot="toast"]').length === expected,
      count,
      { timeout: 5000 }
    )
    .then(() => settle(page))
    .catch(() => null);

/** Toasts appear in a live region without taking focus, and can be reached and dismissed. */
async function operateToast(session, { controls, toasts, realTime }, check) {
  const { page, cdp } = session;
  const buttons = async () => (await tree(cdp)).filter(({ name }) => name === DISMISS).length;
  const last = controls.at(-1).name;
  const region = page.locator('[role="status"]');
  const statuses = (await tree(cdp)).filter(({ role }) => role === "status").length;
  check("sr-role", statuses === 1, `expected 1 status region before any toast, found ${statuses}`);
  for (const [index, { name }] of controls.entries())
    for (const key of index === 0 ? ["Enter", "Space"] : ["Enter"]) {
      await tabTo(page, index);
      await press(page, key);
      await page.waitForTimeout(50);
      const titles = toasts[index];
      const text = await region.innerText();
      check(
        "kbd-operate",
        (await buttons()) === titles.length && titles.every((title) => text.includes(title)),
        `${key} on "${name}" does not show: ${titles.join("; ")}`
      );
      const newest = await page.evaluate(() => {
        const box = [...document.querySelectorAll('[data-slot="toast"]')]
          .at(-1)
          ?.getBoundingClientRect();
        return Boolean(box) && box.top >= 0 && box.bottom <= window.innerHeight;
      });
      check("kbd-operate", newest, `${key} on "${name}" shows the newest toast outside the window`);
      const kept = await focused(page, cdp);
      check("kbd-focus-return", kept === name, `a new toast moves focus to ${kept ?? "nothing"}`);
      if (index === 0 && key === "Enter") await checkAxe(page, "toast", check);
      for (let left = titles.length; left > 0; left--) {
        // From the last control on the page, Tab must reach the first toast.
        while ((await focused(page, cdp)) !== last) await press(page, "Tab");
        await press(page, "Tab");
        const target = await focused(page, cdp);
        check("kbd-reach", target === DISMISS, `Tab from "${last}" reaches ${target ?? "nothing"}`);
        if (target !== DISMISS) return;
        await checkFocusedNow(session, DISMISS, check);
        if (realTime && key === "Enter") {
          // Toasts leave after 6 seconds, but not while one has focus.
          await page.waitForTimeout(7000);
          check("kbd-operate", (await buttons()) === 1, "a toast leaves while it has focus");
        }
        // Blurring for the picture made the toast forget where focus came from.
        await press(page, "Shift+Tab");
        await press(page, "Tab");
        await press(page, key);
        await toastsLeft(page, left - 1);
        check("kbd-operate", (await buttons()) === left - 1, `${key} does not dismiss the toast`);
        const back = await focused(page, cdp);
        check(
          "kbd-focus-return",
          back === last,
          `after dismissing, focus is on ${back ?? "nothing"}, expected "${last}"`
        );
        if (back !== last) return;
      }
    }
}

/** By `kind` in components.mjs. */
export const interactions = {
  ...widgets,
  button: operateButtons,
  toggle: operateToggles,
  dialog: operateDialog,
  radio: (session, expected, check) =>
    (expected.group ? operateRadios : operateSingleRadios)(session, expected, check),
  disclosure: operateDisclosure,
  field: operateFields,
  "input-group": operateInputGroup,
  accordion: operateAccordion,
  tooltip: operateTooltip,
  toast: operateToast
};
