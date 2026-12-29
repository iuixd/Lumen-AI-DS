/**
 * Keyboard use of components with their own key patterns: menus, tabs, sliders,
 * calendars, and the rest. The keys come from the WAI-ARIA patterns
 * (https://www.w3.org/WAI/ARIA/apg/patterns/). Simple controls are in interactions.mjs.
 */
import {
  checkAxe,
  checkFocusedNow,
  checkFocusVisible,
  checkTree,
  enabled,
  list,
  operateButtons,
  operateFields,
  operateToggles,
  same,
  tabStops,
  tabTo
} from "./interactions.mjs";
import { focused, picture, press, settle, tree } from "./page.mjs";

const namesOf = (controls) => enabled(controls).map(({ name }) => name);

/** Waits up to two seconds for something that a timer or an animation delays. */
async function eventually(page, test) {
  for (let wait = 0; wait < 40; wait++) {
    if (await test()) return true;
    await page.waitForTimeout(50);
  }
  return false;
}

/** Presses each key and compares the focused control: `[key, name]`. */
async function walk(session, steps, check, { visible = true } = {}) {
  const { page, cdp } = session;
  const seen = new Set();
  for (const [key, name] of steps) {
    await press(page, key);
    const target = await focused(page, cdp);
    check("kbd-operate", target === name, `${key} moves to "${target}", expected "${name}"`);
    if (visible && target === name && !seen.has(name)) await checkFocusedNow(session, name, check);
    seen.add(name);
  }
}

async function returned({ page, cdp }, name, how, check) {
  await eventually(page, async () => (await focused(page, cdp)) === name);
  const target = await focused(page, cdp);
  check(
    "kbd-focus-return",
    target === name,
    `after ${how}, focus is on "${target ?? "nothing"}", expected "${name}"`
  );
}

const exposes = async (cdp, name) => (await tree(cdp)).some((item) => item.name === name);

/** Buttons, links, fields, and switches from other components, in one story. */
async function operateMixed(session, expected, check) {
  const { page, cdp } = session;
  await operateFields(session, expected, check);
  await operateToggles(session, expected, check);
  for (const name of expected.expands ?? []) {
    const isExpanded = () =>
      page.evaluate(() => document.activeElement.getAttribute("aria-expanded"));
    await tabTo(
      page,
      tabStops(expected).findIndex((control) => control.name === name)
    );
    for (const [key, value] of [
      ["Enter", "true"],
      ["Space", "false"]
    ]) {
      await press(page, key);
      const actual = await isExpanded();
      check("kbd-operate", actual === value, `${key} leaves "${name}" expanded ${actual}`);
      check("sr-state", actual === value, `"${name}" exposes expanded ${actual} after ${key}`);
    }
  }
  for (const name of expected.keepsFocus ?? []) {
    await tabTo(
      page,
      tabStops(expected).findIndex((control) => control.name === name)
    );
    const before = await page.evaluateHandle(() => document.activeElement);
    await press(page, "Enter");
    await page.waitForTimeout(50);
    check(
      "kbd-focus-return",
      await before.evaluate((element) => element === document.activeElement),
      `Enter on "${name}" loses focus`
    );
  }
  // Content that is being regenerated comes back.
  if (expected.keepsFocus)
    await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
  for (const pair of expected.swaps ?? []) {
    const names = [...pair];
    await tabTo(
      page,
      tabStops(expected).findIndex((control) => control.name === names[0])
    );
    for (const key of ["Enter", "Space"]) {
      names.reverse();
      await press(page, key);
      check("kbd-operate", !(await exposes(cdp, names[1])), `${key} on "${names[1]}" does nothing`);
      await returned(session, names[0], `${key} on "${names[1]}"`, check);
    }
  }
  for (const [name, key, edge] of expected.scrolls ?? [])
    await scrolls(
      session,
      tabStops(expected).findIndex((control) => control.name === name),
      {
        name,
        key,
        edge,
        check
      }
    );
  // Last, because it stops every click before the page can react to it.
  await operateButtons({ ...session, isolated: true }, expected, check);
}

/** The key scrolls the focused area. */
async function scrolls({ page }, index, { name, key, edge, check }) {
  await tabTo(page, index);
  const position = () => page.evaluate((side) => document.activeElement[side], edge);
  const before = await position();
  await press(page, key);
  const moved = await eventually(page, async () => (await position()) > before);
  check("kbd-operate", moved, `${key} does not scroll "${name}"`);
}

async function operateScroll(session, { stops, scroll }, check) {
  for (const [index, name] of stops.entries())
    await scrolls(session, index, { name, ...scroll, check });
}

/** Arrow keys, Home, and End move between tabs, skip disabled ones, and show the panel. */
async function operateTabs(session, { controls, panels }, check) {
  const { page, cdp } = session;
  const names = namesOf(controls);
  const last = names.at(-1);
  await tabTo(page, 0);
  for (const [key, name] of [
    ...names.slice(1).map((item) => ["ArrowRight", item]),
    ["ArrowRight", names[0]],
    ["ArrowLeft", last],
    ["Home", names[0]],
    ["End", last]
  ]) {
    await walk(session, [[key, name]], check);
    const nodes = await tree(cdp);
    const selected = nodes.filter((item) => item.role === "tab" && item.selected);
    check(
      "sr-state",
      same(
        selected.map((item) => item.name),
        [name]
      ),
      `after ${key}, ${list(selected.map((item) => item.name))} is selected, expected "${name}"`
    );
    check(
      "sr-name",
      nodes.some((item) => item.role === "tabpanel" && item.name === name) &&
        nodes.some((item) => item.role === "StaticText" && item.name === panels[name]),
      `after ${key}, the panel of "${name}" is not exposed`
    );
  }
}

/** Arrow and page keys change the value; Home and End go to the limits. */
async function operateSlider(session, { controls, max, step = 1 }, check) {
  const { page, cdp } = session;
  const thumbs = enabled(controls);
  for (const [index, { name, value }] of thumbs.entries()) {
    await tabTo(page, index);
    const single = thumbs.length === 1;
    for (const [key, expected] of [
      ["ArrowRight", value + step],
      ["ArrowLeft", value],
      ["ArrowUp", value + step],
      ["ArrowDown", value],
      ["PageUp", value + 10 * step],
      ["PageDown", value],
      ...(single
        ? [
            ["End", max],
            ["Home", 0]
          ]
        : [])
    ]) {
      await press(page, key);
      const node = (await tree(cdp)).find((item) => item.role === "slider" && item.name === name);
      check("kbd-operate", node?.value === expected, `${key} sets "${name}" to ${node?.value}`);
      check(
        "sr-state",
        node?.value === expected,
        `"${name}" exposes ${node?.value} after ${key}, expected ${expected}`
      );
    }
  }
}

/**
 * One Tab stop per group. Arrow keys on both axes move between radios and wrap;
 * `select: "Space"` is for a group where they do not select by themselves.
 */
async function operateRadioGroups(session, { groups, select }, check) {
  const { page, cdp } = session;
  const state = () =>
    page.evaluate(() => {
      const group = document.activeElement.closest('[role="radiogroup"]');
      const checked = group?.querySelectorAll('[aria-checked="true"]') ?? [];
      return {
        group: group?.getAttribute("aria-label"),
        only: checked.length === 1 && checked[0] === document.activeElement
      };
    });
  for (const [index, { name, options, selected }] of groups.entries()) {
    await tabTo(page, index);
    check("sr-name", (await state()).group === name, `the group is not named "${name}"`);
    let at = options.indexOf(selected);
    for (const [key, move] of [
      ...options.map(() => ["ArrowRight", 1]),
      ["ArrowDown", 1],
      ["ArrowLeft", -1],
      ...options.map(() => ["ArrowUp", -1])
    ]) {
      at = (at + move + options.length) % options.length;
      await walk(session, [[key, options[at]]], check);
      if (select) await press(page, select);
      const node = (await tree(cdp)).find((item) => item.focused && item.role === "radio");
      check(
        "sr-state",
        node?.checked === "true" && (await state()).only,
        `after ${key}, "${options[at]}" is not the only selected radio`
      );
    }
  }
}

/** One Tab stop; arrow keys, Home, and End move, and Space and Enter press each button. */
async function operateToolbar(session, { controls }, check) {
  const { page, cdp } = session;
  const names = namesOf(controls);
  const last = names.at(-1);
  await tabTo(page, 0);
  await walk(
    session,
    [
      ...names.slice(1).map((name) => ["ArrowRight", name]),
      ["ArrowRight", names[0]],
      ["ArrowLeft", last],
      ["Home", names[0]],
      ["End", last]
    ],
    check
  );
  for (const [key, expected] of [
    ["Space", "true"],
    ["Enter", "false"]
  ]) {
    await press(page, key);
    const node = (await tree(cdp)).find((item) => item.role === "button" && item.name === last);
    check("kbd-operate", node?.pressed === expected, `${key} leaves "${last}" ${node?.pressed}`);
    check("sr-state", node?.pressed === expected, `"${last}" pressed is ${node?.pressed}`);
  }
}

/** Enter and Space open a named panel and move focus inside; Escape closes it. */
async function operatePopover(session, { controls, panel }, check) {
  const { page, cdp } = session;
  const [{ name: opener }] = controls;
  const dialog = async () => (await tree(cdp)).find(({ role }) => role === "dialog");
  await tabTo(page, 0);
  if (await dialog()) {
    await press(page, "Escape");
    check("kbd-operate", !(await dialog()), "Escape does not close the open popover");
    await tabTo(page, 0);
  }
  for (const key of ["Enter", "Space"]) {
    await press(page, key);
    const node = await dialog();
    check("kbd-operate", node, `${key} on "${opener}" does not open the popover`);
    if (!node) return;
    check(
      "sr-name",
      node.name === panel,
      `the popover is named "${node.name}", expected "${panel}"`
    );
    const inside = await page.evaluate(() =>
      Boolean(document.activeElement?.closest('[role="dialog"]'))
    );
    check("kbd-reach", inside, `${key} does not move focus into the popover`);
    if (key === "Enter") await checkAxe(page, "popover", check);
    await press(page, "Escape");
    check("kbd-operate", !(await dialog()), "Escape does not close the popover");
    await returned(session, opener, "Escape", check);
  }
}

/** Focus shows the card, and leaving or Escape hides it. */
async function operateHoverCard(session, { controls, card }, check) {
  const { page, cdp } = session;
  const [{ name }] = controls;
  const shown = async () => (await tree(cdp)).some((item) => item.name.includes(card));
  const hidden = async () => !(await shown());
  await tabTo(page, 0);
  check("kbd-operate", await eventually(page, shown), `focus on "${name}" does not show the card`);
  await press(page, "Escape");
  // A card that was already open is closed here before focus's 700 ms open timer
  // ends. The timer must not open it again.
  await page.waitForTimeout(1000);
  check("kbd-operate", await hidden(), "the card opens again after Escape");
  await tabTo(page, 0);
  await eventually(page, shown);
  await checkAxe(page, "hover card", check);
  await press(page, "Escape");
  check("kbd-operate", await eventually(page, hidden), "Escape does not hide the card");
  await returned(session, name, "Escape", check);
  await tabTo(page, 0);
  await eventually(page, shown);
  await press(page, "Tab");
  check("kbd-operate", await eventually(page, hidden), "the card stays after focus leaves");
}

/** Digits fill the code, and Backspace removes the last. */
async function operateCode({ page, cdp }, { controls, length }, check) {
  if (!enabled(controls).length) return;
  await tabTo(page, 0);
  await press(page, "ControlOrMeta+a");
  const full = "123456789".slice(0, length);
  await page.keyboard.type(full);
  for (const [how, expected] of [
    ["typing", full],
    ["Backspace", full.slice(0, -1)]
  ]) {
    if (how === "Backspace") await press(page, how);
    await settle(page);
    const value = await page.evaluate(() => document.activeElement.value);
    check("kbd-operate", value === expected, `${how} gives "${value}", expected "${expected}"`);
    const node = (await tree(cdp)).find((item) => item.focused && item.role === "textbox");
    check("sr-state", String(node?.value) === expected, `exposes "${node?.value}" after ${how}`);
  }
}

/** The keys that open a list also move into it; Enter chooses and Escape does not. */
async function operateSelect(session, { controls, options }, check) {
  const { page, cdp } = session;
  if (!enabled(controls).length) return;
  const [{ name }] = controls;
  const names = namesOf(options);
  const isOpen = async () => (await tree(cdp)).some(({ role }) => role === "listbox");
  const value = async () => (await tree(cdp)).find(({ role }) => role === "combobox")?.value;
  const before = await value();
  for (const key of ["Enter", "Space", "ArrowDown"]) {
    await tabTo(page, 0);
    await press(page, key);
    await eventually(page, isOpen);
    check("kbd-operate", await isOpen(), `${key} on "${name}" does not open the list`);
    if (!(await isOpen())) return;
    if (key === "Enter") {
      checkTree(await tree(cdp), options, check);
      await walk(
        session,
        [
          ["End", names.at(-1)],
          ["Home", names[0]],
          ...names.slice(1).map((item) => ["ArrowDown", item]),
          ...(names.length > 1 ? [["ArrowUp", names.at(-2)]] : [])
        ],
        check
      );
    }
    await press(page, "Escape");
    check("kbd-operate", !(await isOpen()), "Escape does not close the list");
    check("sr-state", (await value()) === before, "Escape changes the value");
    await returned(session, name, "Escape", check);
  }
  await press(page, "Enter");
  await eventually(page, isOpen);
  await press(page, "End");
  await press(page, "Enter");
  await returned(session, name, "Enter on an option", check);
  check("kbd-operate", (await value()) === names.at(-1), `Enter chooses "${await value()}"`);
  check("sr-state", (await value()) === names.at(-1), `the list shows "${await value()}"`);
}

const menuOpen = async (cdp) => (await tree(cdp)).some(({ role }) => role === "menu");

/** Checks one open menu: its items, its keys, and Escape. */
async function checkMenu(session, { opener, name, items }, check, bar = []) {
  const { page, cdp } = session;
  const nodes = await tree(cdp);
  const menu = nodes.find(({ role }) => role === "menu");
  check("sr-name", menu.name === name, `the menu is named "${menu.name}", expected "${name}"`);
  const roles = new Set(items.map(({ role }) => role));
  // `bar` lists a menubar's own items, which have the same role.
  checkTree(
    nodes.filter((node) => roles.has(node.role) && !bar.includes(node.name)),
    items,
    check
  );
  const names = namesOf(items);
  await walk(
    session,
    [
      ["End", names.at(-1)],
      ["Home", names[0]],
      ...(names.length > 1
        ? [
            ["ArrowDown", names[1]],
            ["ArrowUp", names[0]]
          ]
        : [])
    ],
    check
  );
  // Now, with an item highlighted, so the contrast on it is measured as well.
  await checkAxe(page, "menu", check, OPEN_MENU);
  await press(page, "Escape");
  check("kbd-operate", !(await menuOpen(cdp)), "Escape does not close the menu");
  check("kbd-no-trap", !(await menuOpen(cdp)), "Escape does not release focus from the menu");
  await returned(session, opener, "Escape", check);
}

/**
 * False alarms on an open menu: Radix hides the page behind it but axe counts the
 * trigger as focusable, and the arrow keys scroll a long menu. See docs/accessibility.md.
 */
const OPEN_MENU = {
  "aria-hidden-focus": ["#storybook-root"],
  "scrollable-region-focusable": ['[role="menu"]']
};

/** Each entry of `menus` opens with `keys`; `at` is the opener's place in the Tab order. */
async function operateMenus(session, expected, check) {
  const { page, cdp } = session;
  for (const menu of expected.menus) {
    const { at = 0, opener, items, keys = ["Enter", "Space", "ArrowDown"] } = menu;
    const first = namesOf(items)[0];
    for (const [count, key] of keys.entries()) {
      await tabTo(page, at);
      await press(page, key);
      const opened = await eventually(page, () => menuOpen(cdp));
      check("kbd-operate", opened, `${key} on "${opener}" does not open the menu`);
      if (!opened) return;
      if (count === 0) await checkMenu(session, menu, check);
      else {
        await press(page, "Home");
        const target = await focused(page, cdp);
        check("kbd-operate", target === first, `${key}, then Home moves to "${target}"`);
        // Enter chooses the item, closes the menu, and gives focus back.
        await press(page, "Enter");
        const closed = await eventually(page, async () => !(await menuOpen(cdp)));
        check("kbd-operate", closed, `Enter on "${first}" does not close the menu`);
        await returned(session, opener, `Enter on "${first}"`, check);
        const { role, checked } = items[0];
        if (role === "menuitemcheckbox" && count === 1) {
          await press(page, "Enter");
          await eventually(page, () => menuOpen(cdp));
          const node = (await tree(cdp)).find((item) => item.role === role && item.name === first);
          check("sr-state", node?.checked !== checked, `"${first}" is still ${node?.checked}`);
          await press(page, "Enter");
          await eventually(page, async () => !(await menuOpen(cdp)));
        }
      }
    }
  }
  if (expected.controls.length > expected.menus.length)
    await operateButtons({ ...session, isolated: true }, expected, check);
}

/** One Tab stop; arrow keys move between menus, and open the next one from inside a menu. */
async function operateMenubar(session, { controls, menus, submenu }, check) {
  const { page, cdp } = session;
  const names = namesOf(controls);
  await tabTo(page, 0);
  if (names.length > 1)
    await walk(
      session,
      [
        ...names.slice(1).map((name) => ["ArrowRight", name]),
        ["ArrowRight", names[0]],
        ["ArrowLeft", names.at(-1)],
        ["Home", names[0]],
        ["End", names.at(-1)]
      ],
      check
    );
  for (const menu of menus)
    for (const key of ["Enter", "Space", "ArrowDown"]) {
      await tabTo(page, 0);
      for (
        let count = 0;
        (await focused(page, cdp)) !== menu.opener && count < names.length;
        count++
      )
        await press(page, "ArrowRight");
      await press(page, key);
      const opened = await eventually(page, () => menuOpen(cdp));
      check("kbd-operate", opened, `${key} on "${menu.opener}" does not open the menu`);
      if (!opened) return;
      if (key === "Enter") await checkMenu(session, menu, check, names);
      else {
        await press(page, "Escape");
        await returned(session, menu.opener, "Escape", check);
      }
    }
  if (!submenu) return;
  await tabTo(page, 0);
  await press(page, "Home");
  await press(page, "Enter");
  await eventually(page, () => menuOpen(cdp));
  for (let count = 0; (await focused(page, cdp)) !== submenu.opener && count < 10; count++)
    await press(page, "ArrowDown");
  await press(page, "ArrowRight");
  const opened = await eventually(
    page,
    async () => (await focused(page, cdp)) === submenu.items[0]
  );
  check("kbd-operate", opened, `ArrowRight does not open the "${submenu.opener}" submenu`);
  await walk(session, [["ArrowDown", submenu.items[1]]], check);
  await press(page, "ArrowLeft");
  await returned(session, submenu.opener, "ArrowLeft", check);
  await press(page, "ArrowLeft");
  await press(page, "Escape");
}

/**
 * Radix puts an empty Tab stop beside the open section, which passes focus on at once.
 */
const FOCUS_PROXY = { "aria-hidden-focus": ['span[aria-hidden="true"][tabindex="0"]'] };

/** Enter opens a section whose links follow in the Tab order; Escape closes it. */
async function operateNavigation(session, { controls, sections }, check) {
  const { page, cdp } = session;
  for (const { at, opener, links } of sections)
    for (const key of ["Enter", "Space"]) {
      await tabTo(page, at);
      await press(page, key);
      const expanded = async () =>
        (await tree(cdp)).find(({ role, name }) => role === "button" && name === opener)?.expanded;
      const opened = await eventually(page, expanded);
      check("kbd-operate", opened, `${key} does not open "${opener}"`);
      check("sr-state", opened, `"${opener}" is not exposed as expanded after ${key}`);
      if (!opened) return;
      const all = (await tree(cdp)).filter(({ role }) => role === "link").map(({ name }) => name);
      check(
        "sr-role",
        links.every((name) => all.includes(name)),
        `links: ${list(all)}`
      );
      await walk(
        session,
        links.map((name) => ["Tab", name]),
        check
      );
      if (key === "Enter") await checkAxe(page, "navigation menu", check, FOCUS_PROXY);
      await press(page, "Escape");
      check(
        "kbd-operate",
        await eventually(page, async () => !(await expanded())),
        `Escape does not close "${opener}"`
      );
      await returned(session, opener, "Escape", check);
    }
  const rest = controls.filter(({ expanded }) => expanded === undefined);
  if (rest.length)
    await operateButtons({ ...session, isolated: true }, { controls, only: rest }, check);
}

/** Focus stays in the search field while the arrow keys move through the results. */
async function operateCommand(session, { controls, query }, check) {
  const { page, cdp, helper } = session;
  let last;
  await tabTo(page, 0);
  const options = async () => (await tree(cdp)).filter(({ role }) => role === "option");
  const names = namesOf(controls.filter(({ role }) => role === "option"));
  const marked = () =>
    page.evaluate(() => {
      const id = document.activeElement.getAttribute("aria-activedescendant");
      const element = id && document.getElementById(id);
      return element?.getAttribute("aria-selected") === "true" ? element.textContent.trim() : null;
    });
  const plain = (name) => name.replaceAll(" ", "");
  if (names.length) {
    await page.evaluate(() => {
      window.chosen = [];
      document.addEventListener(
        "cmdk-item-select",
        (event) => window.chosen.push(event.target.textContent.trim()),
        true
      );
    });
    for (const [key, name] of [
      // The first option is chosen before any key is pressed.
      ["Tab", names[0]],
      ["End", names.at(-1)],
      ["Home", names[0]],
      ...(names.length > 1
        ? [
            ["ArrowDown", names[1]],
            ["ArrowUp", names[0]]
          ]
        : [])
    ]) {
      if (key !== "Tab") await press(page, key);
      const text = await marked();
      check("kbd-operate", plain(text ?? "") === plain(name), `${key} moves to "${text}"`);
      check("sr-state", plain(text ?? "") === plain(name), `"${name}" is not exposed as current`);
      // The list does not scroll for these keys, so the last picture shows the same place.
      const now = await picture(page, {
        indicator: '[role="option"][aria-selected="true"]',
        area: null
      });
      if (key.startsWith("Arrow")) await checkFocusVisible(helper, [{ name, ...now }], last, check);
      last = now;
      if (key === "End") await checkAxe(page, "command menu", check);
    }
    await press(page, "Enter");
    const chosen = await page.evaluate(() => window.chosen);
    check("kbd-operate", chosen.length === 1, `Enter chooses ${chosen.length} items`);
  }
  await press(page, "ControlOrMeta+a");
  await page.keyboard.type(query.text);
  await settle(page);
  const found = (await options()).map(({ name }) => name);
  check("kbd-operate", same(found, query.finds), `"${query.text}" finds ${list(found)}`);
  if (query.message)
    check(
      "sr-name",
      (await tree(cdp)).some(({ role, name }) => role === "StaticText" && name === query.message),
      `"${query.message}" is not exposed`
    );
}

/** `[key, day]` for the date grid, then Enter to choose. The date is fixed by `now`. */
async function operateCalendar(session, { controls, stops, days, chosen }, check) {
  const { page, cdp } = session;
  await tabTo(page, stops.length - 1);
  await walk(session, days, check);
  await press(page, "Enter");
  await settle(page);
  const target = await focused(page, cdp);
  check("kbd-operate", target === chosen, `Enter leaves "${target}", expected "${chosen}"`);
  check("sr-state", target === chosen, `the chosen day is exposed as "${target}"`);
  await operateButtons(
    { ...session, isolated: true },
    { controls, only: controls.slice(0, 2) },
    check
  );
}

/** The buttons and arrow keys move one slide; focus survives the first and last slide. */
async function operateCarousel(session, { slides }, check) {
  const { page, cdp } = session;
  const [previous, next] = ["Previous slide", "Next slide"];
  const usable = async () =>
    (await tree(cdp))
      .filter(({ role, disabled }) => role === "button" && !disabled)
      .map(({ name }) => name);
  await tabTo(page, 0);
  for (const [forward, back] of [
    ["Enter", "Space"],
    ["ArrowRight", "ArrowLeft"]
  ]) {
    for (const [key, left, right] of [
      [forward, previous, next],
      [back, next, previous]
    ]) {
      for (let count = 1; count < slides; count++) {
        await press(page, key);
        const names = await usable();
        const both = names.length === 2;
        check(
          "kbd-operate",
          count < slides - 1 ? both : same(names, [left]),
          `after ${key} ${count} times, the usable buttons are ${list(names)}`
        );
      }
      const target = await focused(page, cdp);
      check(
        "kbd-focus-return",
        target === left,
        `at the end, focus moves from "${right}" to "${target ?? "nothing"}", expected "${left}"`
      );
    }
  }
}

/** Arrow keys move the divider both ways, and Home and End to its limits. */
async function operateSplitter(session, { controls, vertical }, check) {
  const { page, cdp } = session;
  const [grow, shrink] = vertical ? ["ArrowDown", "ArrowUp"] : ["ArrowRight", "ArrowLeft"];
  for (const [index, { name, role }] of controls.entries()) {
    await tabTo(page, index);
    const value = async () =>
      Number((await tree(cdp)).find((item) => item.role === role && item.name === name)?.value);
    let before = await value();
    for (const [key, direction] of [
      [shrink, -1],
      [grow, 1],
      ["Home", -1],
      ["End", 1]
    ]) {
      await press(page, key);
      const after = await value();
      const moved = (after - before) * direction > 0;
      check("kbd-operate", moved, `${key} moves "${name}" from ${before} to ${after}`);
      check("sr-state", moved, `"${name}" exposes ${after} after ${key}`);
      before = after;
    }
    // Leave room for the next divider.
    await press(page, "Home");
  }
}

/** Enter and Space open a row. The story answers with a browser dialog. */
async function operateRows({ page }, { stops }, check) {
  const messages = [];
  page.on("dialog", (dialog) => {
    messages.push(dialog.message());
    return dialog.dismiss();
  });
  for (const [index, name] of (stops ?? []).entries())
    for (const key of ["Enter", "Space"]) {
      messages.length = 0;
      await tabTo(page, index);
      await press(page, key);
      check("kbd-operate", same(messages, [`Open ${name}`]), `${key} on "${name}": ${messages}`);
    }
}

/** Submitting an empty form exposes the error on its field and moves focus there. */
async function operateForm(session, expected, check) {
  const { page, cdp } = session;
  await operateFields(session, expected, check);
  if (!expected.error) return;
  await tabTo(page, 0);
  await press(page, "ControlOrMeta+a");
  await press(page, "Delete");
  await tabTo(page, 1);
  await press(page, "Enter");
  const [{ name }] = expected.controls;
  const field = async () => (await tree(cdp)).find(({ role }) => role === "textbox");
  await eventually(page, async () => (await field())?.invalid === "true");
  const node = await field();
  check("sr-state", node.invalid === "true", `"${name}" invalid is ${node.invalid}`);
  check(
    "sr-name",
    node.description.includes(expected.error),
    `"${name}" is described as "${node.description}"`
  );
  await returned(session, name, "a failed submit", check);
}

/** Two files go through the whole upload. No step may leave the user without focus. */
async function operateUpload(session, expected, check) {
  const { page, cdp } = session;
  await operateFields(session, expected, check);
  const find = async (role, name) =>
    (await tree(cdp)).find((item) => item.role === role && item.name === name);
  const exposed = (role, name) =>
    eventually(page, async () => {
      const node = await find(role, name);
      return node && !node.disabled;
    });
  const kept = async (when) =>
    check(
      "kbd-focus-return",
      await eventually(page, () =>
        page.evaluate(
          () => document.activeElement !== document.body && document.activeElement.isConnected
        )
      ),
      `focus is lost after ${when}`
    );
  /** Tabs to a button, so the test also fails when it cannot be reached. */
  const use = async (name, key = "Enter") => {
    for (let count = 0; count < 12 && (await focused(page, cdp)) !== name; count++)
      await press(page, "Tab");
    check("kbd-reach", (await focused(page, cdp)) === name, `Tab does not reach "${name}"`);
    await press(page, key);
  };
  const choose = async () => {
    await page.locator('input[type="file"]').focus();
    await page.locator('input[type="file"]').setInputFiles(
      ["one.pdf", "two.pdf"].map((name) => ({
        name,
        mimeType: "application/pdf",
        buffer: Buffer.from("test")
      }))
    );
    await exposed("button", "Remove one.pdf");
    await kept("choosing files");
  };
  await choose();
  for (const [name, next] of [
    ["one.pdf", "two.pdf"],
    ["two.pdf", null]
  ]) {
    await use(`Remove ${name}`);
    check("sr-role", await exposed("dialog", "Remove file?"), "no dialog asks to confirm");
    await use("Remove file");
    const target = next ? `Remove ${next}` : "Upload files";
    check("kbd-operate", await exposed("button", target), `"${name}" is not removed`);
    await kept(`removing ${name}`);
  }
  await choose();
  await use("Cancel");
  check("kbd-operate", await exposed("button", "Upload files"), "Cancel does not start over");
  await kept("Cancel");
  await choose();
  // Each file takes about two seconds.
  for (let wait = 0; wait < 5 && !(await exposed("button", "Create Project")); wait++);
  await use("Create Project", "Space");
  await kept("Create Project");
  if (!expected.failure) {
    const node = await find("heading", "Creating your project");
    check("sr-state", node, "the new step is not exposed");
    return;
  }
  check("kbd-operate", await exposed("button", "Try again"), "no button tries again");
  check(
    "sr-state",
    await find("StaticText", expected.failure),
    "the reason of the failure is not exposed"
  );
  await kept("a failed project");
}

/** By `kind` in the expectations. */
export const widgets = {
  mixed: operateMixed,
  scroll: operateScroll,
  tabs: operateTabs,
  slider: operateSlider,
  "radio-groups": operateRadioGroups,
  toolbar: operateToolbar,
  popover: operatePopover,
  "hover-card": operateHoverCard,
  code: operateCode,
  select: operateSelect,
  menus: operateMenus,
  menubar: operateMenubar,
  navigation: operateNavigation,
  command: operateCommand,
  calendar: operateCalendar,
  carousel: operateCarousel,
  splitter: operateSplitter,
  rows: operateRows,
  form: operateForm,
  upload: operateUpload
};
