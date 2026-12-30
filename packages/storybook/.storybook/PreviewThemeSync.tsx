import { useEffect, useRef, type PropsWithChildren } from "react";
import { DocsContainer, DocsContext, type DocsContainerProps } from "@storybook/blocks";
import { addons } from "storybook/internal/preview-api";

const SET_GLOBALS = "setGlobals";
const GLOBALS_UPDATED = "globalsUpdated";
const CURRENT_STORY_WAS_SET = "currentStoryWasSet";
const STORY_ARGS_UPDATED = "storyArgsUpdated";

interface GlobalsEventPayload {
  globals?: Record<string, unknown>;
}

interface StoryArgsUpdatedPayload {
  storyId?: string;
  args?: Record<string, unknown>;
}

/** Pages that fill the whole area, without Storybook's Docs layout and text styles. */
const FULL_PAGES = [
  "maturity-and-conformance--docs",
  "foundations-color-roles--docs",
  "foundations-font-families--docs",
  "foundations-motion--docs",
  "foundations-opacity--docs",
  "foundations-palettes--docs",
  "foundations-radius--docs",
  "foundations-size--docs",
  "foundations-typography--docs"
];
const isFullPage = () =>
  FULL_PAGES.includes(new URLSearchParams(window.location.search).get("id") ?? "");

// A page without stories has no story context to read the theme from, so keep
// the last one that Storybook announced.
let lastTheme: unknown;
for (const event of [SET_GLOBALS, GLOBALS_UPDATED])
  addons.getChannel().on(event, ({ globals }: GlobalsEventPayload) => {
    lastTheme = globals?.theme;
  });

// Storybook keeps the same frame when a reader goes from Docs to a story, so the
// mark that preview-head.html sets on the first page must follow. Styles use it
// to give a docs page and a story their own background. It reads the address,
// because the examples on a docs page send this event to the page too.
addons.getChannel().on(CURRENT_STORY_WAS_SET, () => {
  const viewMode = new URLSearchParams(window.location.search).get("viewMode");
  document.documentElement.toggleAttribute("data-lumen-docs", viewMode === "docs");
});

function themeFromContext(context: DocsContainerProps["context"]): unknown {
  try {
    const { story } = context.resolveOf("story", ["story"]);
    return context.getStoryContext(story).globals.theme;
  } catch {
    return lastTheme;
  }
}

function addReloadButtons() {
  document.querySelectorAll<HTMLElement>(".sbdocs-preview").forEach((preview) => {
    if (preview.querySelector(".lumen-preview-reload")) return;

    const resetZoomButton = preview.querySelector<HTMLButtonElement>('button[title="Reset zoom"]');
    const toolbarIcons = resetZoomButton?.parentElement;
    if (!toolbarIcons) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "lumen-preview-reload";
    button.title = "Reload preview";
    button.setAttribute("aria-label", "Reload preview");
    button.innerHTML = `
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M20 11a8 8 0 1 0-2.34 5.66" />
        <path d="M20 4v7h-7" />
      </svg>
    `;
    button.addEventListener("click", () => {
      const iframe = preview.querySelector<HTMLIFrameElement>("iframe");
      if (!iframe) return;

      try {
        iframe.contentWindow?.location.reload();
      } catch {
        iframe.src = iframe.src;
      }
    });
    toolbarIcons.append(button);
  });
}

/**
 * With `docs.story.inline: false`, each embedded preview is its own iframe.
 * That iframe's `withThemeByDataAttribute` decorator sets its *own*
 * `data-theme` from the globals it had at mount — toggling the toolbar
 * afterwards reaches the outer Docs document (handled below) but doesn't
 * reliably re-run inside iframes that already finished loading. Without
 * this, the iframe's own tokens (e.g. --color-text-title) stay on their
 * old value while only the outer `.sbdocs-preview` background (driven by
 * data-preview-theme) flips dark, making icons render in light-mode
 * (near-black) color against what only looks like a dark box.
 */
function applyIframeTheme(iframe: HTMLIFrameElement, theme: string) {
  try {
    const html = iframe.contentDocument?.documentElement;
    if (html && html.getAttribute("data-theme") !== theme) {
      html.setAttribute("data-theme", theme);
    }
  } catch {
    // Not yet navigated past about:blank, or (unexpectedly) cross-origin.
  }
}

function applyThemeToAllIframes(theme: string) {
  document.querySelectorAll<HTMLIFrameElement>(".sbdocs-preview iframe").forEach((iframe) => {
    applyIframeTheme(iframe, theme);
  });
}

/** The height of an example that fills the screen, such as a page or an open dialog. */
const SCREEN_HEIGHT = 640;
const MAX_HEIGHT = 1600;
/** Stops an example that is always a little taller than its frame. */
const MAX_HEIGHT_CHANGES = 10;

/** The room below an open menu, for its shadow. */
const MENU_MARGIN = 16;
/** The room below a Select for its list. It closes when its frame changes size, so make room first. */
const SELECT_LIST_HEIGHT = 240;
const SELECT = 'button[role="combobox"][aria-autocomplete="none"]';

/**
 * The height that open menus, popovers and lists need. They do not make the page
 * taller, so the page height alone would cut them off. A list that shrinks to fit
 * the frame scrolls, so count its full content.
 */
function openMenuHeight(html: HTMLElement, height: number) {
  const heights = [...html.querySelectorAll("[data-radix-popper-content-wrapper]")].map((menu) => {
    if (menu.querySelector("[data-radix-select-viewport]")) return 0;
    const { top, bottom, height: shown } = menu.getBoundingClientRect();
    if (bottom <= 0) return 0; // Not placed yet.
    const full = Math.max(shown, menu.firstElementChild?.scrollHeight ?? 0);
    // Above the frame: make room for it below its button instead.
    return Math.ceil((top < 0 ? height : top) + full) + MENU_MARGIN;
  });
  const selects = [...html.querySelectorAll(SELECT)].map(
    (button) => Math.ceil(button.getBoundingClientRect().bottom) + SELECT_LIST_HEIGHT
  );
  return Math.max(0, ...heights, ...selects);
}

/** Makes a preview as tall as its example, so that nothing is cut off or scrolls. */
function fitIframeHeight(iframe: HTMLIFrameElement) {
  const frame = iframe.parentElement;
  const html = iframe.contentDocument?.documentElement;
  const root = iframe.contentDocument?.getElementById("storybook-root");
  if (!frame || !html || !root?.firstElementChild) return;

  const height = iframe.clientHeight;
  const fillsScreen =
    Math.abs(root.getBoundingClientRect().height - height) <= 1 ||
    [...html.querySelectorAll(".fixed")].some(
      (element) => element.getBoundingClientRect().height >= height - 1
    );
  // A horizontal scrollbar takes room from the example.
  const scrollbar = height - html.clientHeight;
  const wanted = Math.min(
    Math.max(
      html.scrollHeight + scrollbar,
      openMenuHeight(html, height),
      fillsScreen ? SCREEN_HEIGHT : 0
    ),
    MAX_HEIGHT
  );
  const missing = wanted - height;
  const changes = Number(iframe.dataset.lumenHeightChanges ?? 0);
  // The same amount missing again: the example grows with its frame.
  if (missing <= 0 || changes >= MAX_HEIGHT_CHANGES) return;
  if (iframe.dataset.lumenMissing === String(missing)) return;

  frame.style.height = `${wanted}px`;
  iframe.dataset.lumenMissing = String(missing);
  iframe.dataset.lumenHeightChanges = String(changes + 1);
}

/** Fits the preview again when the example changes, or when a menu or a dialog opens in it. */
function watchIframeHeight(iframe: HTMLIFrameElement) {
  const body = iframe.contentDocument?.body;
  const root = iframe.contentDocument?.getElementById("storybook-root");
  if (!body || !root || body.dataset.lumenHeightWatched) return;
  body.dataset.lumenHeightWatched = "true";

  const fit = () => fitIframeHeight(iframe);
  new ResizeObserver(fit).observe(root);
  // Menus and dialogs are added to the end of the body, and a submenu to its menu.
  new MutationObserver(() => window.setTimeout(fit, 50)).observe(body, {
    childList: true,
    subtree: true
  });
}

const IFRAME_POLL_INTERVAL_MS = 300;
const IFRAME_POLL_ATTEMPTS = 30;

function wireIframeThemeSync(iframe: HTMLIFrameElement, currentTheme: () => string | undefined) {
  if (iframe.dataset.lumenThemeWired) return;
  iframe.dataset.lumenThemeWired = "true";

  // The iframe's `src` starts navigating the instant it's inserted, so a
  // one-shot `load` listener attached here can race the real navigation and
  // never fire again. Poll for a few seconds instead, re-asserting the
  // theme on the (possibly newly-swapped-in) document until it sticks.
  let attempts = 0;
  const interval = window.setInterval(() => {
    attempts += 1;
    const theme = currentTheme();
    if (theme) applyIframeTheme(iframe, theme);
    watchIframeHeight(iframe);
    fitIframeHeight(iframe);
    if (attempts >= IFRAME_POLL_ATTEMPTS) window.clearInterval(interval);
  }, IFRAME_POLL_INTERVAL_MS);

  // The lumen-preview-reload button (and Storybook's own reload) re-navigate
  // the iframe later, well past the polling window — resume enforcing then.
  iframe.addEventListener("load", () => {
    const theme = currentTheme();
    if (theme) applyIframeTheme(iframe, theme);
    watchIframeHeight(iframe);
  });
}

function storyIdFromIframe(iframe: HTMLIFrameElement): string | undefined {
  return iframe.id.startsWith("iframe--") ? iframe.id.slice("iframe--".length) : undefined;
}

function encodeArgValue(value: unknown): string {
  if (value === undefined || value === null) return "";
  return encodeURIComponent(String(value));
}

/**
 * Matches Storybook's own shareable-URL args format (`buildArgsParam` in
 * @storybook/router): `key:value;key2:value2`, percent-encoded values.
 * Storybook's args-from-URL restoration — a stable, widely used feature for
 * sharing story links with preset args — decodes and coerces this the same
 * way no matter where the URL came from, which is what makes reloading a
 * nested iframe with args baked into its `src` a safe way to apply changes.
 */
function buildArgsParam(args: Record<string, unknown>): string {
  return Object.entries(args)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}:${encodeArgValue(value)}`)
    .join(";");
}

/**
 * The Controls addon's args updates only reach the primary story; they
 * don't propagate into embedded (docs.story.inline: false) preview
 * iframes, which each run their own separate, unreachable preview/channel
 * instance — the same isolation that breaks theme sync above. There's no
 * supported way to poke React props directly across that boundary, so
 * reload the iframe with the new args encoded in its URL instead, mirroring
 * what happens when a user opens a shared Storybook link with args set.
 */
function applyIframeArgs(iframe: HTMLIFrameElement, args: Record<string, unknown>) {
  const argsParam = buildArgsParam(args);
  if (iframe.dataset.lumenArgs === argsParam) return;
  iframe.dataset.lumenArgs = argsParam;

  const url = new URL(iframe.src, window.location.href);
  // buildArgsParam already percent-encodes each value (colons/semicolons
  // stay literal, matching Storybook's own shareable-URL format) —
  // url.searchParams.set() would encode the whole string a *second* time,
  // turning e.g. "%20" into "%2520" and corrupting any arg with a space.
  url.searchParams.delete("args");
  const base = `${url.pathname}${url.search}`;
  const nextSrc = argsParam ? `${base}${url.search ? "&" : "?"}args=${argsParam}` : base;
  if (iframe.getAttribute("src") !== nextSrc) {
    iframe.setAttribute("src", nextSrc);
  }
}

// Controls fire on every keystroke/drag — batch rapid changes into one
// reload instead of thrashing the iframe on each intermediate value.
const ARGS_RELOAD_DEBOUNCE_MS = 500;

/** Mirrors Storybook's theme global onto the outer Docs document and every embedded preview iframe. */
export const PreviewThemeSync = ({ children, context }: PropsWithChildren<DocsContainerProps>) => {
  const themeRef = useRef<string | undefined>(undefined);
  const fullPage = isFullPage();

  useEffect(() => {
    const applyTheme = (theme: unknown) => {
      if (theme === "light" || theme === "dark") {
        themeRef.current = theme;
        document.documentElement.setAttribute("data-preview-theme", theme);
        // The page itself uses token colors, so it needs the theme too.
        document.documentElement.setAttribute("data-theme", theme);
        applyThemeToAllIframes(theme);
      }
    };

    // The manager URL is not the URL of the nested Docs iframe. The prepared
    // story context contains the globals Storybook resolved for this render.
    applyTheme(themeFromContext(context));

    const handleGlobals = (payload: GlobalsEventPayload) => applyTheme(payload.globals?.theme);
    context.channel.on(GLOBALS_UPDATED, handleGlobals);
    return () => {
      context.channel.off(GLOBALS_UPDATED, handleGlobals);
      document.documentElement.removeAttribute("data-theme");
    };
  }, [context]);

  useEffect(() => {
    let debounceTimer: number | undefined;

    const handleArgsUpdated = ({ storyId, args }: StoryArgsUpdatedPayload) => {
      if (!storyId || !args) return;
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        document.querySelectorAll<HTMLIFrameElement>(".sbdocs-preview iframe").forEach((iframe) => {
          if (storyIdFromIframe(iframe) === storyId) applyIframeArgs(iframe, args);
        });
      }, ARGS_RELOAD_DEBOUNCE_MS);
    };

    context.channel.on(STORY_ARGS_UPDATED, handleArgsUpdated);
    return () => {
      window.clearTimeout(debounceTimer);
      context.channel.off(STORY_ARGS_UPDATED, handleArgsUpdated);
    };
  }, [context]);

  useEffect(() => {
    const sync = () => {
      addReloadButtons();
      document.querySelectorAll<HTMLIFrameElement>(".sbdocs-preview iframe").forEach((iframe) => {
        wireIframeThemeSync(iframe, () => themeRef.current);
      });
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  if (fullPage) return <DocsContext.Provider value={context}>{children}</DocsContext.Provider>;
  return <DocsContainer context={context}>{children}</DocsContainer>;
};
