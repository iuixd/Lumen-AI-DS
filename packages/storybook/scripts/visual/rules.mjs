/** What the visual regression check captures, and what counts as a change (P1.08). */

export const THEMES = ["light", "dark"];
export const DESKTOP = { name: "desktop", width: 1280, height: 800 };
export const PHONE = { name: "phone", width: 390, height: 844 };

/**
 * Chromium can redraw only the changed part of an area, such as after a theme
 * switch, and keep the rest. Smooth edges then differ between identical runs by
 * more than the tolerances below. This makes it redraw everything.
 */
export const BROWSER_ARGS = ["--disable-partial-raster"];

/** Colour channels may differ by this much (0-255). Identical runs differ by 1. */
export const CHANNEL_TOLERANCE = 2;
/** A picture may have this many differing pixels, such as one uneven curve edge. */
export const PIXEL_TOLERANCE = 10;

/**
 * A slow or busy machine can still give an uneven picture once in a while.
 * Stories that changed are captured again this many times, and only changes that
 * appear every time are reported. A long list of changes is not noise, so it is
 * reported without the extra captures.
 */
export const RECHECKS = 2;
export const RECHECK_LIMIT = 40;

/** The label that a reviewer adds to accept the changes in a pull request. */
export const APPROVAL_LABEL = "visual-change-approved";

/**
 * Full-page stories are captured at phone width too. This reads the address and
 * not the title, because a component keeps its address when its sidebar group
 * changes (SideNav is in Navigation, for example).
 */
const PHONE_ADDRESS = /^(layout|patterns)-/;
/** Shows generated counts and versions, which change without a visual change. */
const SKIPPED_SECTIONS = ["Governance"];

const section = (title) => title.split("/")[0];

/**
 * Stories that change by themselves on a timer, and how long they take to end
 * (ms). They pause between steps, so two pictures can match before the end.
 */
export const SELF_CHANGING = { "composite-fileuploadprogresslist--live-progress": 3000 };

/** Every picture to take, from a built Storybook's index.json. */
export function planCaptures(index) {
  return Object.values(index.entries)
    .filter((entry) => entry.type === "story" && !SKIPPED_SECTIONS.includes(section(entry.title)))
    .flatMap((entry) => {
      const sizes = PHONE_ADDRESS.test(entry.id) ? [DESKTOP, PHONE] : [DESKTOP];
      return sizes.map((size) => ({
        id: entry.id,
        title: `${entry.title} / ${entry.name}`,
        size
      }));
    });
}

export const isChanged = ({ sameSize, pixels }) => !sameSize || pixels > PIXEL_TOLERANCE;

/**
 * The result of the check. Stories that fail to render always fail it, because
 * nobody can review a picture that does not exist. Removed stories count as a
 * change; new stories have nothing to compare with, so they only get listed.
 */
export function decide({ changed, removed, failed }, approved) {
  if (failed.length > 0) return { ok: false, reason: "Some stories did not render." };
  if (changed.length + removed.length === 0) return { ok: true, reason: "No visual changes." };
  return approved
    ? { ok: true, reason: `Visual changes approved with the ${APPROVAL_LABEL} label.` }
    : { ok: false, reason: "Visual changes need a review." };
}
