/** What a user does with each kind of component, using only the keyboard. */
import { getViolations, injectAxe } from "axe-playwright";
import { focusChange, focused, picture, press, settle, tree } from "./page.mjs";
import { isFocusVisible } from "./rules.mjs";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const enabled = (controls) => controls.filter(({ disabled }) => !disabled);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const list = (names) =>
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

/** Compares each stop's picture with one where none of the stops has focus. */
async function checkFocusVisible(helper, stops, unfocused, check) {
  for (const { name, box, png } of stops) {
    if (!box) continue;
    const change = await focusChange(helper, unfocused.png, png, box);
    check(
      "kbd-focus-visible",
      isFocusVisible({ ...change, ...box }),
      `"${name}" focus indicator is too weak: ${Math.round(change.pixels)} pixels reach 3:1, strongest ${change.contrast}:1`
    );
  }
}

/** Tabs through the story in both directions, from one edge to the other. */
export async function checkTabOrder({ page, cdp, helper }, names, check) {
  await page.locator("#before-story").focus();
  await settle(page);
  const unfocused = await picture(page);
  const stops = [];
  // One press more than expected, so an extra stop or a trap is seen.
  for (let count = 0; count <= names.length; count++) {
    await press(page, "Tab");
    const name = await focused(page, cdp);
    if (name === "after-story") break;
    stops.push({ name, ...(await picture(page)) });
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
async function tabTo(page, index) {
  await page.locator("#before-story").focus();
  for (let count = 0; count <= index; count++) await press(page, "Tab");
}

async function operateButtons({ page }, { controls }, check) {
  await page.evaluate(() => {
    window.clicked = [];
    document.addEventListener("click", (event) =>
      window.clicked.push(event.target.closest("button"))
    );
  });
  // Only the buttons: a field next to one is tested by operateFields.
  for (const [index, { role, name }] of enabled(controls).entries())
    for (const key of role === "button" ? ["Enter", "Space"] : []) {
      await tabTo(page, index);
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

async function operateToggles({ page, cdp }, { controls, fixed }, check) {
  if (fixed) return;
  for (const [index, { role, name, checked }] of enabled(controls).entries()) {
    await tabTo(page, index);
    const opposite = checked === "true" ? "false" : "true";
    for (const expected of [opposite, checked]) {
      await press(page, "Space");
      const node = (await tree(cdp)).find((item) => item.role === role && item.name === name);
      check(
        "kbd-operate",
        node?.checked === expected,
        `Space leaves "${name}" ${node?.checked}, expected ${expected}`
      );
      check(
        "sr-state",
        node?.checked === expected,
        `"${name}" is exposed as ${node?.checked} after Space, expected ${expected}`
      );
    }
  }
}

async function operateDialog({ page, cdp, helper }, { controls, dialog }, check) {
  const opener = controls[0].name;
  const names = dialog.controls.map(({ name }) => name);
  const isOpen = async () => (await tree(cdp)).some(({ role }) => role === "dialog");
  const open = async (key) => {
    await tabTo(page, 0);
    await press(page, key);
    const opened = await isOpen();
    check("kbd-operate", opened, `${key} on "${opener}" does not open the dialog`);
    return opened;
  };
  const closed = async (how) => {
    // Focus returns just after the dialog is removed.
    await page.waitForTimeout(50);
    const stillOpen = await isOpen();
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
  const unfocused = await picture(page);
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

/** axe on content that the story scan (`pnpm test:a11y`) sees only while closed. */
async function checkAxe(page, what, check) {
  await injectAxe(page);
  const violations = await getViolations(page, undefined, {
    runOnly: { type: "tag", values: WCAG_TAGS }
  });
  check(
    "axe-open",
    violations.length === 0,
    `axe on the open ${what}: ${violations.map(({ id, nodes }) => `${id} (${nodes.map(({ target }) => target.join(" ")).join(", ")})`).join("; ")}`
  );
}

/** Compares the focused control with the same view after it loses focus. */
async function checkFocusedNow({ page, helper }, name, check) {
  const focus = await picture(page);
  const held = await page.evaluateHandle(() => document.activeElement);
  await held.evaluate((element) => element.blur());
  await settle(page);
  const unfocused = await picture(page);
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

/** Buttons next to a field work, and so does the field. */
async function operateInputGroup(session, expected, check) {
  await operateButtons(session, expected, check);
  await operateFields(session, expected, check);
}

/** Typing reaches the field, and its new value is exposed. */
async function operateFields({ page, cdp }, { controls, multiline }, check) {
  for (const [index, { role, name }] of enabled(controls).entries()) {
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
  button: operateButtons,
  toggle: operateToggles,
  dialog: operateDialog,
  radio: operateRadios,
  field: operateFields,
  "input-group": operateInputGroup,
  accordion: operateAccordion,
  tooltip: operateTooltip,
  toast: operateToast
};
