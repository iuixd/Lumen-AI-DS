import { addons } from "@storybook/manager-api";
import { GLOBALS_UPDATED, NAVIGATE_URL } from "storybook/internal/core-events";

/**
 * Keeps the page that a reader just opened.
 *
 * When the preview announces its toolbar settings, such as the theme, Storybook 8
 * writes them to the address, together with the page it remembers. For a moment
 * after a link in a page opens another page, it still remembers the page before,
 * so it goes back to that page. A click in the sidebar does not have this moment.
 * `pnpm test:sidebar` forces it; try to remove this file after a Storybook upgrade.
 */
const pageIn = (search: string) => /[?&]path=([^&#]*)/.exec(search)?.[1];

// This runs before Storybook adds its own listeners, so the address is not changed yet.
addons.ready().then((channel) => {
  channel.on(GLOBALS_UPDATED, () => {
    const opened = pageIn(window.location.search);
    // Storybook's listener is in the same task. A microtask runs after it, and
    // before React shows anything.
    queueMicrotask(() => {
      const { search } = window.location;
      const written = pageIn(search);
      if (!opened || !written || opened === written) return;
      channel.emit(NAVIGATE_URL, search.replace(`path=${written}`, `path=${opened}`), {
        replace: true
      });
    });
  });
});
