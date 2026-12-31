/** Opens a story and reads focus, the accessibility tree, and focus indicators. */
import { MIN_CONTRAST } from "./rules.mjs";

/** Around a control, wide enough for every Lumen focus ring and its offset. */
const PADDING = 10;

/** Pictures are taken at twice the size, so a line on a half pixel stays sharp. */
export const SCALE = 2;

const NO_MOTION =
  "*, *::before, *::after { transition-duration: 0s !important; transition-delay: 0s !important; animation-duration: 0s !important; animation-delay: 0s !important; }";

const PHOTO = '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"/>';

/** Tab selects the text in a field. That highlight is not a focus indicator. */
const NO_SELECTION =
  "::selection { background: transparent !important; color: inherit !important; }";

/**
 * Makes long timers 20 times longer, so a toast cannot leave while a slow
 * machine checks it. The clock slows down with them, because a toast uses it to
 * work out how much of its time is left after a pause.
 */
export const slowTimers = (context) =>
  context.addInitScript(() => {
    const original = window.setTimeout;
    window.setTimeout = (handler, delay, ...rest) =>
      original(handler, delay > 1000 ? delay * 20 : delay, ...rest);
    const now = Date.now.bind(Date);
    const start = now();
    Date.now = () => start + Math.round((now() - start) / 20);
  });

/**
 * `slowdown` runs the page that many times slower, like a busy machine. `now` is
 * the date and time that the story sees.
 */
export async function openStory(context, base, id, theme, { slowdown = 1, now } = {}) {
  const page = await context.newPage();
  // A calendar shows the current month, so its story needs a fixed date.
  if (now) await page.clock.setFixedTime(new Date(now));
  // Only the story itself: web fonts do not affect these checks. Photos become an
  // empty picture, so their names can be checked; ".invalid" addresses still fail.
  // Font stylesheets get an empty answer, because Storybook stops when one fails.
  await page.route("**/*", (route) => {
    const request = route.request();
    const { hostname } = new URL(request.url());
    if (hostname === "127.0.0.1") return route.continue();
    if (request.resourceType() === "image" && !hostname.endsWith(".invalid"))
      return route.fulfill({ contentType: "image/svg+xml", body: PHOTO });
    return request.resourceType() === "stylesheet"
      ? route.fulfill({ contentType: "text/css", body: "" })
      : route.abort();
  });
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
  await page.waitForFunction(
    () => /\bsb-show-(main|errordisplay|nopreview)\b/.test(document.body.className),
    null,
    { timeout: 30_000 }
  );
  // Storybook shows the story area just before React fills it.
  await page.waitForFunction(
    () =>
      !document.body.classList.contains("sb-show-main") ||
      document.querySelector("#storybook-root")?.childElementCount > 0,
    null,
    { timeout: 30_000 }
  );
  await page.addStyleTag({ content: `${NO_MOTION} ${NO_SELECTION}` });
  // Hidden buttons before and after the story show where Tab enters and leaves it.
  await page.evaluate((value) => {
    document.documentElement.setAttribute("data-theme", value);
    const root = document.querySelector("#storybook-root");
    for (const [name, where] of [
      ["before-story", "beforebegin"],
      ["after-story", "afterend"]
    ]) {
      const edge = document.createElement("button");
      edge.id = name;
      edge.textContent = name;
      edge.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0";
      root.insertAdjacentElement(where, edge);
    }
  }, theme);
  await settle(page);
  if (!(await page.evaluate(() => document.body.classList.contains("sb-show-main"))))
    throw new Error("Storybook shows an error instead of the story.");
  const cdp = await context.newCDPSession(page);
  await cdp.send("Accessibility.enable");
  if (slowdown > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: slowdown });
  return { page, cdp };
}

export const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)))
      )
  );

/**
 * Waits until the browser exposes this many pictures. Avatar shows its initials,
 * and adds the picture only when it has loaded, so the page has nothing to wait
 * for before that. Returns false when the pictures do not come in time.
 */
export async function waitForPictures({ page, cdp }, count, limit = 10_000) {
  const end = Date.now() + limit;
  for (;;) {
    const nodes = await tree(cdp);
    if (nodes.filter(({ role }) => role === "image").length >= count) return true;
    if (Date.now() >= end) return false;
    await settle(page);
  }
}

/**
 * Holds the key until the page has reacted, as a person does. RadioGroup selects
 * only while an arrow key is down, so an instant release can come too early.
 */
export async function press(page, key) {
  if (key.includes("+")) await page.keyboard.press(key);
  else {
    await page.keyboard.down(key);
    await settle(page);
    await page.keyboard.up(key);
  }
  await settle(page);
}

/** Chromium lists nodes level by level. A screen reader meets them in this order. */
export function readingOrder(nodes) {
  const byId = new Map(nodes.map((node) => [node.nodeId, node]));
  const ordered = [];
  const visit = (node) => {
    if (!node) return;
    ordered.push(node);
    for (const id of node.childIds ?? []) visit(byId.get(id));
  };
  for (const node of nodes) if (!byId.has(node.parentId)) visit(node);
  return ordered;
}

/** What the browser exposes to assistive technology, without ignored nodes. */
export async function tree(cdp) {
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  return readingOrder(nodes)
    .filter((node) => !node.ignored)
    .map((node) => {
      const property = (name) => node.properties?.find((item) => item.name === name)?.value.value;
      return {
        role: node.role?.value,
        name: node.name?.value ?? "",
        description: node.description?.value ?? "",
        checked: property("checked"),
        disabled: property("disabled") ?? false,
        expanded: property("expanded"),
        invalid: property("invalid"),
        pressed: property("pressed"),
        selected: property("selected"),
        popup: property("hasPopup"),
        required: property("required"),
        level: property("level"),
        value: node.value?.value,
        focused: property("focused") ?? false
      };
    })
    .filter(({ name }) => name !== "before-story" && name !== "after-story");
}

/** Name of the focused control, "before-story" or "after-story", or null for none. */
export async function focused(page, cdp) {
  const edge = await page.evaluate(() => document.activeElement?.id);
  if (edge === "before-story" || edge === "after-story") return edge;
  const node = (await tree(cdp)).find((item) => item.focused && item.role !== "RootWebArea");
  return node ? node.name : null;
}

/** The part of the window around `box`, or all of it when there is none. */
function clipAround(box, { width, height }) {
  if (!box) return { x: 0, y: 0, width, height };
  const x = Math.max(0, Math.floor(box.x - PADDING));
  const y = Math.max(0, Math.floor(box.y - PADDING));
  const right = Math.min(width, Math.ceil(box.x + box.width + PADDING) + 1);
  const bottom = Math.min(height, Math.ceil(box.y + box.height + PADDING) + 1);
  // Outside the window there is nothing to see, and nothing to crop.
  return right > x && bottom > y
    ? { x, y, width: right - x, height: bottom - y }
    : { x: 0, y: 0, width, height };
}

/**
 * The focused element's place and a picture of it, which is only that part of the
 * window unless `area` says otherwise. `indicator` selects what shows focus when
 * it is not the focused element itself. `area: null` is the whole window.
 */
export async function picture(page, { indicator, area } = {}) {
  const box = await page.evaluate((selector) => {
    const active = document.activeElement;
    if (!active || active === document.body) return null;
    const element = (selector && document.querySelector(selector)) || active;
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  }, indicator);
  const clip = clipAround(area === undefined ? box : area, page.viewportSize());
  const png = await page.screenshot({ caret: "hide", clip });
  return { box, x: clip.x, y: clip.y, png: png.toString("base64") };
}

/** Area around `box`, in CSS pixels, that differs by at least MIN_CONTRAST between two pictures. */
export function focusChange(helper, before, after, box) {
  return helper.evaluate(
    async ({ before, after, box, padding, scale, minContrast }) => {
      const x = Math.max(0, Math.floor((box.x - padding) * scale));
      const y = Math.max(0, Math.floor((box.y - padding) * scale));
      const width = Math.ceil((box.width + 2 * padding) * scale);
      const height = Math.ceil((box.height + 2 * padding) * scale);
      const read = async ({ png, x: left, y: top }) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = new OffscreenCanvas(width, height);
        const drawing = canvas.getContext("2d");
        drawing.drawImage(image, left * scale - x, top * scale - y);
        return drawing.getImageData(0, 0, width, height).data;
      };
      const linear = (value) =>
        value <= 0.04045 * 255 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4;
      const luminance = (data, at) =>
        0.2126 * linear(data[at]) + 0.7152 * linear(data[at + 1]) + 0.0722 * linear(data[at + 2]);
      const [a, b] = await Promise.all([read(before), read(after)]);
      let pixels = 0;
      let contrast = 1;
      for (let at = 0; at < a.length; at += 4) {
        const [low, high] = [luminance(a, at), luminance(b, at)].sort((p, q) => p - q);
        const ratio = (high + 0.05) / (low + 0.05);
        if (ratio >= minContrast) pixels++;
        contrast = Math.max(contrast, ratio);
      }
      return { pixels: pixels / scale ** 2, contrast: Math.round(contrast * 100) / 100 };
    },
    { before, after, box, padding: PADDING, scale: SCALE, minContrast: MIN_CONTRAST }
  );
}
