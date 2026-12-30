import { addons, type API } from "@storybook/manager-api";
import { motion } from "@lumen/tokens";

/**
 * Makes the sidebar an accordion that follows the open page: one group is open
 * at a time, and one component in it.
 *
 * Storybook 8 keeps the open rows in private state and has no setting for this.
 * This file is the only place that works with Storybook's own rows. It presses
 * Storybook's own buttons, so Storybook's state always agrees with the screen.
 * A collapsed row leaves the page at once in Storybook, so a collapse shrinks
 * the rows first, and presses the button after that.
 *
 * Check these after a Storybook upgrade (`pnpm test:sidebar` does):
 * - `#storybook-explorer-tree` and the row attributes `data-item-id`,
 *   `data-parent-id`, `data-ref-id`, `data-nodetype`, and `data-selected`
 * - the rows are one flat list, with a `button[aria-expanded]` in each parent
 * - a click on an open component closes it without opening a page
 * - Storybook opens the parents of a page by itself when the page changes, and
 *   when a sidebar filter is set
 * - a press on a row's button highlights the row that has its `data-item-id`, and
 *   the tree has the highlighted row in `data-highlighted-item-id`
 * - the filter button has the title "Tag filters", and a dot beside it while a
 *   filter is on
 */

const TREE = "#storybook-explorer-tree";
const NOTE_ID = "lumen-sidebar-current-page";
const EXPAND_MS = motion.duration.slow.value;
const COLLAPSE_MS = 150;
/** Goes a little past the full height and settles. Only for opening: rows that leave do not bounce. */
const EXPAND_EASING = motion.easing.spring.value;

const styles = `
  /* This would open several components, which the accordion closes again. */
  ${TREE} [data-action="expand-all"] { display: none; }

  ${TREE} button[aria-expanded] div:has(> svg[width="8"]) {
    transform: none !important;
    transition: transform ${COLLAPSE_MS}ms ease-out !important;
  }
  ${TREE} button[aria-expanded="true"] div:has(> svg[width="8"]) {
    transform: rotateZ(90deg) !important;
    transition-duration: ${EXPAND_MS}ms !important;
    transition-timing-function: ${EXPAND_EASING} !important;
  }

  /* The closed heading that contains the open page. The text for screen readers
     is in #${NOTE_ID}. A border, so it also shows in high contrast mode. */
  ${TREE} button[aria-describedby="${NOTE_ID}"]::after {
    content: "";
    flex: none;
    align-self: center;
    border: 3px solid #1e2021;
    border-radius: 50%;
  }

  @media (prefers-reduced-motion: reduce) {
    ${TREE} button[aria-expanded] div:has(> svg[width="8"]) { transition: none !important; }
  }
`;

interface Row {
  id: string;
  parent: string | null;
  element: HTMLElement;
  /** Only on groups and components. */
  button: HTMLButtonElement | null;
  expanded: boolean;
}

interface Closing {
  animations: Animation[];
  rows: HTMLElement[];
  /** The closing row and the open rows inside it. */
  ids: string[];
}

export function startSidebarAccordion(api: API): () => void {
  const root = document.getElementById("root") ?? document.body;
  const stopped = new AbortController();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let tree: HTMLElement | null = null;
  /** The next change shows at once: a first load, or the end of a search. */
  let instant = true;
  /** The rows seen while a filter is on. */
  const filtered = new Set<string>();
  /** The page that the sidebar followed last. Null when it shows no such page. */
  let page: string | null | undefined;
  /** The parents of a new page, until the sidebar shows them. */
  let goal: string[] | null = null;
  let goalTimer = 0;
  let open = new Set<string>();
  let shown = new Set<string>();
  let anchor: { element: HTMLElement; top: number } | null = null;
  let frame = 0;
  let pressing = false;
  /** Rows that a person asked to open, by click or, until this time, by key. */
  const asked = new Set<string>();
  let keyUntil = 0;
  const closing = new Map<string, Closing>();
  const opening = new Map<HTMLElement, Animation>();

  const style = document.createElement("style");
  style.textContent = styles;
  const note = document.createElement("span");
  note.id = NOTE_ID;
  note.hidden = true;
  note.textContent = "Contains current page";
  document.head.append(style);
  document.body.append(note);

  const isClosing = (id: string) => [...closing.values()].some(({ ids }) => ids.includes(id));

  const readRows = (): Row[] =>
    [...(tree?.querySelectorAll<HTMLElement>('[data-ref-id="storybook_internal"]') ?? [])].map(
      (element) => {
        const id = element.dataset.itemId ?? "";
        const button = element.querySelector<HTMLButtonElement>("button[aria-expanded]");
        return {
          id,
          parent: element.dataset.parentId ?? null,
          element,
          button,
          expanded: button?.getAttribute("aria-expanded") === "true" && !isClosing(id)
        };
      }
    );

  const parentsOf = (id: string | undefined): string[] => {
    const parents: string[] = [];
    let entry = id ? api.resolveStory(id) : undefined;
    while (entry && "parent" in entry && entry.parent) {
      parents.push(entry.parent);
      entry = api.resolveStory(entry.parent);
    }
    return parents;
  };

  const inside = (rows: Row[], id: string) => {
    const found = new Set([id]);
    return rows.filter((row) => {
      const match = row.parent !== null && found.has(row.parent);
      if (match) found.add(row.id);
      return match;
    });
  };

  const scroller = () => {
    let element = tree?.parentElement;
    while (element && !/auto|scroll/.test(getComputedStyle(element).overflowY)) {
      element = element.parentElement;
    }
    return element ?? null;
  };

  /** Keeps the clicked heading in place while rows above it change height. */
  const holdAnchor = () => {
    if (anchor?.element.isConnected) {
      const moved = anchor.element.getBoundingClientRect().top - anchor.top;
      const area = scroller();
      if (area && Math.abs(moved) >= 1) area.scrollTop += moved;
    }
  };

  /** Scrolls only as far as needed to show the open page's row. */
  const revealPage = () => {
    const row = tree?.querySelector<HTMLElement>('[data-selected="true"]');
    const area = scroller();
    if (!row || !area) return;
    const { top, bottom } = row.getBoundingClientRect();
    const view = area.getBoundingClientRect();
    const footer = document.getElementById("sidebar-bottom-wrapper")?.getBoundingClientRect();
    const end = footer?.height ? Math.min(view.bottom, footer.top) : view.bottom;
    if (top < view.top) area.scrollTop -= view.top - top;
    else if (bottom > end) area.scrollTop += bottom - end;
  };

  let revealWhenSettled = false;
  const settle = () => {
    holdAnchor();
    if (closing.size || opening.size) {
      frame = requestAnimationFrame(settle);
      return;
    }
    frame = 0;
    anchor = null;
    if (revealWhenSettled && !goal) {
      revealWhenSettled = false;
      revealPage();
    }
  };
  const startSettling = () => {
    if (!frame) frame = requestAnimationFrame(settle);
  };

  /** Animates one row between no height and its own height, from where it is now. */
  const resize = (element: HTMLElement, show: boolean, fromNothing: boolean) => {
    const now = getComputedStyle(element);
    const from = fromNothing
      ? { height: "0px", minHeight: "0px", opacity: "0" }
      : { height: now.height, minHeight: "0px", opacity: now.opacity };
    opening.get(element)?.cancel();
    opening.delete(element);
    // Without an animation, this is the row's own height.
    const running = element.getAnimations().filter((item) => item.id === "lumen-sidebar");
    running.forEach((item) => item.cancel());
    const full = { height: getComputedStyle(element).height, minHeight: "0px", opacity: "1" };
    const none = { height: "0px", minHeight: "0px", opacity: "0" };
    return element.animate([from, show ? full : none], {
      id: "lumen-sidebar",
      duration: show ? EXPAND_MS : COLLAPSE_MS,
      easing: show ? EXPAND_EASING : "ease-out",
      fill: show ? "none" : "forwards"
    });
  };

  const show = (element: HTMLElement, fromNothing: boolean) => {
    const animation = resize(element, true, fromNothing);
    opening.set(element, animation);
    const done = () => {
      if (opening.get(element) === animation) opening.delete(element);
    };
    animation.finished.then(done, done);
    startSettling();
  };

  /** Presses Storybook's own buttons. It has closed nothing until now. */
  const commit = (id: string) => {
    const entry = closing.get(id);
    if (!entry) return;
    closing.delete(id);
    const pressed = entry.ids.map((item) => readRows().find((row) => row.id === item));
    // Storybook highlights the row whose button is pressed, as if a person chose it.
    // It finds that row by this attribute, so hide it, unless the highlighted row is
    // about to leave: then the highlight must move, or the arrow keys lose their place.
    const highlighted = tree?.dataset.highlightedItemId;
    const leaves = entry.rows.some((row) => row.dataset.itemId === highlighted);
    pressing = true;
    // The rows inside come first, while they are still on the page.
    for (const row of pressed.reverse()) {
      if (!leaves) row?.element.removeAttribute("data-item-id");
      row?.button?.click();
      if (!leaves) row?.element.setAttribute("data-item-id", row.id);
    }
    pressing = false;
    entry.rows.forEach((row) => row.removeAttribute("inert"));
  };

  const close = (rows: Row[], row: Row, animate: boolean) => {
    const content = inside(rows, row.id);
    const ids = [row.id, ...content.filter(({ expanded }) => expanded).map(({ id }) => id)];
    const elements = content.map(({ element }) => element);
    if (elements.some((element) => element.contains(document.activeElement))) {
      row.button?.focus({ preventScroll: true });
    }
    for (const item of [row, ...content]) {
      if (ids.includes(item.id)) item.button?.setAttribute("aria-expanded", "false");
    }
    elements.forEach((element) => element.setAttribute("inert", ""));
    const animations = animate ? elements.map((element) => resize(element, false, false)) : [];
    const entry = { animations, rows: elements, ids };
    closing.set(row.id, entry);
    const finish = () => {
      if (closing.get(row.id) === entry) commit(row.id);
    };
    if (!animate) {
      finish();
      return;
    }
    // A cancelled animation also ends here, for example when a search hides the tree.
    Promise.all(animations.map(({ finished }) => finished)).then(finish, finish);
    startSettling();
  };

  /** Opens a row again that is still closing. */
  const reopen = (id: string) => {
    const [key, entry] = [...closing].find(([, { ids }]) => ids.includes(id)) ?? [];
    if (!key || !entry) return;
    closing.delete(key);
    for (const row of readRows()) {
      if (entry.ids.includes(row.id)) row.button?.setAttribute("aria-expanded", "true");
    }
    for (const element of entry.rows) {
      element.removeAttribute("inert");
      show(element, false);
    }
  };

  const mark = (rows: Row[], parents: string[]) => {
    for (const { id, button, expanded } of rows) {
      if (!button) continue;
      const contains = !expanded && !goal && parents.includes(id);
      if (contains) button.setAttribute("aria-describedby", NOTE_ID);
      else if (button.getAttribute("aria-describedby") === NOTE_ID) {
        button.removeAttribute("aria-describedby");
      }
    }
  };

  /** Asks Storybook to open the parents of the current page again. */
  const openPage = () => void api.experimental_setFilter("lumenSidebar", () => true);

  const setGoal = (parents: string[]) => {
    goal = parents;
    revealWhenSettled = true;
    window.clearTimeout(goalTimer);
    // Storybook does this itself on a page change, but not when a search ends.
    goalTimer = window.setTimeout(() => goal && openPage(), 100);
  };

  const update = () => {
    const current = document.querySelector<HTMLElement>(TREE);
    if (current !== tree) {
      tree = current;
      closing.clear();
      opening.clear();
      open = new Set();
      shown = new Set();
      page = undefined;
      goal = null;
      instant = true;
    }
    if (!tree) return;
    // A search hides the tree. Leave everything alone until it ends.
    if (!tree.getClientRects().length) {
      page = undefined;
      instant = true;
      return;
    }

    let rows = readRows();
    // A filter leaves only a few rows, so show all of them. A row that a person
    // closes stays closed until the filter shows other rows.
    if (isFiltering()) {
      const hasNewRow = rows.some(({ id }) => !filtered.has(id));
      rows.forEach(({ id }) => filtered.add(id));
      if (hasNewRow) api.emit("storiesExpandAll");
      return;
    }
    if (filtered.size) {
      filtered.clear();
      open = new Set();
      page = undefined;
      instant = true;
    }
    if (!rows.length) return;
    // A component with one page is that page's own row, so it is not a parent here.
    const known = new Set(rows.map(({ id }) => id));
    const { storyId: address } = api.getUrlState();
    const above = parentsOf(address);
    const group = above.at(-1);
    // There is no page to follow at `/index.html`, or when the sidebar does not
    // show the page's group. The groups still work.
    const isShown = address && api.resolveStory(address) && (!group || known.has(group));
    const storyId = isShown ? address : null;
    const parents = (isShown ? above : []).filter(
      (id) => known.has(id) || api.resolveStory(id)?.type !== "component" || !isAlone(id)
    );

    if (storyId !== page) {
      page = storyId;
      setGoal(parents);
      goal?.forEach(reopen);
      rows = readRows();
    }

    const animate = !instant && !reducedMotion.matches;
    const expanded = rows.filter((row) => row.expanded);
    let extra: Row[];
    if (goal) {
      const keep = goal;
      extra = expanded.filter(({ id }) => !keep.includes(id));
    } else {
      // A row that a person opened replaces the open row next to it. Storybook also
      // opens the page's parents again whenever its data changes; that is undone.
      const byKey = performance.now() < keyUntil;
      const chosen = new Map<string | null, string>();
      const unasked = new Set<string>();
      for (const { id, parent } of expanded.filter(({ id }) => !open.has(id))) {
        const withParent = parent !== null && asked.has(parent) && parents.includes(id);
        if ((asked.has(id) || byKey || withParent) && !chosen.has(parent)) chosen.set(parent, id);
        else unasked.add(id);
      }
      chosen.forEach((id) => asked.delete(id));
      extra = expanded.filter(
        ({ id, parent }) => unasked.has(id) || (chosen.has(parent) && chosen.get(parent) !== id)
      );
    }
    const extraIds = new Set(extra.map(({ id }) => id));
    const isNested = (row: Row): boolean => {
      const above = rows.find(({ id }) => id === row.parent);
      return above ? extraIds.has(above.id) || isNested(above) : false;
    };
    const waiting = goal?.some((id) => !expanded.some((row) => row.id === id)) ?? false;
    // Expand and collapse start together, so wait until Storybook has opened the page's rows.
    if (!waiting || instant) {
      // A row that was not open before has nothing to animate.
      for (const row of extra.filter((item) => !isNested(item))) {
        close(rows, row, animate && open.has(row.id));
      }
    }

    if (animate) {
      for (const { id, element, parent } of rows) {
        if (parent && shown.size && !shown.has(id) && !element.hasAttribute("inert")) {
          show(element, true);
        }
      }
    }

    if (goal && !waiting) {
      goal = null;
      instant = false;
      window.clearTimeout(goalTimer);
      startSettling();
    }
    rows = readRows();
    open = new Set(rows.filter((row) => row.expanded).map(({ id }) => id));
    shown = new Set(rows.map(({ id }) => id));
    mark(rows, parents);
  };

  function isFiltering() {
    return Boolean(document.querySelector('button[title="Tag filters"]')?.nextElementSibling);
  }

  /** Storybook shows a component with a single docs page or a same-named story as one row. */
  function isAlone(id: string) {
    const entry = api.resolveStory(id);
    return Boolean(entry && "children" in entry && entry.children?.length === 1);
  }

  const onClick = (event: MouseEvent) => {
    if (pressing || !tree || isFiltering()) return;
    const button = (event.target as Element).closest<HTMLButtonElement>("button[aria-expanded]");
    if (!button || !tree.contains(button)) return;
    const rows = readRows();
    const row = rows.find((item) => item.button === button);
    if (!row) return;

    goal = null;
    asked.clear();
    window.clearTimeout(goalTimer);
    revealWhenSettled = false;
    anchor = { element: row.element, top: row.element.getBoundingClientRect().top };
    if (isClosing(row.id)) {
      event.preventDefault();
      event.stopPropagation();
      asked.add(row.id);
      reopen(row.id);
      open.delete(row.id);
      update();
    } else if (row.expanded) {
      event.preventDefault();
      event.stopPropagation();
      close(rows, row, !reducedMotion.matches);
      update();
    } else {
      asked.add(row.id);
    }
    startSettling();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Storybook opens the highlighted row with this key, up to 60ms later.
    if (event.key === "ArrowRight") keyUntil = performance.now() + 150;
  };

  document.addEventListener("click", onClick, { capture: true, signal: stopped.signal });
  document.addEventListener("keydown", onKeyDown, { capture: true, signal: stopped.signal });
  const observer = new MutationObserver(update);
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributeFilter: ["aria-expanded", "data-selected", "style"]
  });
  update();

  return () => {
    stopped.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.clearTimeout(goalTimer);
    [...closing.keys()].forEach(commit);
    opening.forEach((animation) => animation.cancel());
    style.remove();
    note.remove();
  };
}

addons.register("lumen/sidebar-accordion", (api) => {
  startSidebarAccordion(api);
});
