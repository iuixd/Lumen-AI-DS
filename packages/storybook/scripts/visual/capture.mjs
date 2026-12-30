/** Takes a picture of every story in a built Storybook, in both themes. */
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync
} from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { planCaptures, SELF_CHANGING, THEMES } from "./rules.mjs";

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};

export function serve(dir) {
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    const file = path.join(dir, pathname === "/" ? "index.html" : decodeURIComponent(pathname));
    if (!file.startsWith(dir) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const PLACEHOLDER = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#808080"/><circle cx="48" cy="48" r="24" fill="#d0d0d0"/></svg>`;

/**
 * Keeps other websites out of the pictures. Fonts are downloaded once and
 * reused for both sets, photos become a fixed placeholder, and the rest is blocked.
 */
export function createNetwork() {
  const fonts = new Map();
  const download = async (request) => {
    for (let attempt = 1; ; attempt++) {
      try {
        const response = await fetch(request.url(), {
          headers: { "user-agent": (await request.allHeaders())["user-agent"] }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return {
          contentType: response.headers.get("content-type"),
          body: Buffer.from(await response.arrayBuffer())
        };
      } catch (error) {
        // Pictures in a fallback font would all look changed, so stop instead.
        if (attempt === 4) throw new Error(`Font download failed: ${request.url()} (${error})`);
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
      }
    }
  };
  const state = { fontError: null };
  state.handle = async (route) => {
    const request = route.request();
    const { hostname } = new URL(request.url());
    if (hostname === "127.0.0.1") return route.continue();
    if (FONT_HOSTS.includes(hostname)) {
      if (!fonts.has(request.url())) fonts.set(request.url(), download(request));
      try {
        const font = await fonts.get(request.url());
        return await route.fulfill({
          ...font,
          headers: { "access-control-allow-origin": "*" }
        });
      } catch (error) {
        state.fontError ??= error;
        return route.abort();
      }
    }
    // Reserved for addresses that must fail, such as a broken avatar image.
    if (hostname.endsWith(".invalid")) return route.abort();
    if (request.resourceType() === "image")
      return route.fulfill({ contentType: "image/svg+xml", body: PLACEHOLDER });
    return route.abort();
  };
  return state;
}

const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)))
      )
  );

/**
 * Storybook marks a story as shown just before React reports an error in it, so
 * check after the page settles, and again after the pictures are taken.
 */
async function assertRendered(page) {
  if (!(await page.evaluate(() => document.body.classList.contains("sb-show-main"))))
    throw new Error("Storybook shows an error instead of the story.");
}

/** Waits until two pictures in a row match, so drawing and script animations have ended. */
async function stableScreenshot(page) {
  const take = () => page.screenshot({ animations: "disabled", caret: "hide", fullPage: true });
  let previous = await take();
  for (let attempt = 0; attempt < 25; attempt++) {
    await page.waitForTimeout(100);
    const next = await take();
    if (next.equals(previous)) return next;
    previous = next;
  }
  return previous;
}

/**
 * Returns `{ pictures: Map<key, info>, failed }` and writes `<out>/<key>.png`.
 * `only` is a set of `<story id>|<size>` to limit the capture to.
 */
export async function capture({ browser, network, staticDir, out, workers, filter, only }) {
  mkdirSync(out, { recursive: true });
  const index = JSON.parse(readFileSync(path.join(staticDir, "index.json"), "utf8"));
  const queue = planCaptures(index).filter(
    ({ id, size }) => (!filter || id.includes(filter)) && (!only || only.has(`${id}|${size.name}`))
  );
  const server = await serve(path.resolve(staticDir));
  const base = `http://127.0.0.1:${server.address().port}`;
  const pictures = new Map();
  const failed = [];

  async function shoot({ id, title, size }) {
    // A new context per story: focus, storage, and pointer position cannot leak.
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      reducedMotion: "reduce",
      timezoneId: "UTC",
      locale: "en-US"
    });
    const taken = new Map();
    try {
      await context.route("**/*", network.handle);
      const page = await context.newPage();
      await page.clock.setFixedTime(new Date("2026-01-15T10:00:00Z"));
      await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
      await page.waitForFunction(
        () => /\bsb-show-(main|errordisplay|nopreview)\b/.test(document.body.className),
        null,
        { timeout: 30_000 }
      );
      await settle(page);
      await assertRendered(page);
      await page.waitForFunction(() => [...document.images].every((image) => image.complete));
      // Charts draw themselves over about 1.5 seconds and start late, so two
      // early pictures can match before the drawing begins.
      if (await page.locator(".recharts-wrapper").count()) await page.waitForTimeout(2000);
      if (SELF_CHANGING[id]) await page.waitForTimeout(SELF_CHANGING[id]);
      for (const theme of THEMES) {
        await page.evaluate(
          (value) => document.documentElement.setAttribute("data-theme", value),
          theme
        );
        await page.evaluate(() => document.fonts.ready.then(() => null));
        await settle(page);
        const key = `${id}--${size.name}-${theme}`;
        writeFileSync(path.join(out, `${key}.png`), await stableScreenshot(page));
        taken.set(key, { id, title, size: size.name, theme });
      }
      await assertRendered(page);
      for (const [key, info] of taken) pictures.set(key, info);
    } finally {
      await context.close();
    }
  }

  await Promise.all(
    Array.from({ length: workers }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        try {
          await shoot(job);
        } catch {
          // One retry, for a slow machine. A story that fails twice is reported.
          try {
            await shoot(job);
          } catch (error) {
            failed.push({ title: job.title, size: job.size.name, error: String(error) });
          }
        }
      }
    })
  );
  server.close();
  if (network.fontError) throw network.fontError;
  return { pictures, failed };
}
