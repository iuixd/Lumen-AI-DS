/** Rules for the behavior check that need no browser. */

/** WCAG 1.4.11: a focus indicator needs this contrast with what was there before. */
export const MIN_CONTRAST = 3;

/** Share of the control's outline that must change by at least MIN_CONTRAST. */
export const MIN_OUTLINE_SHARE = 0.75;

/**
 * Whether a focus indicator is visible: the pixels that changed enough must
 * cover about as much area as a 1 px line around the control. The share leaves
 * room for rounded corners and smoothed edges.
 */
export function isFocusVisible({ pixels, width, height }) {
  return pixels >= 2 * (width + height) * MIN_OUTLINE_SHARE;
}

/** Differences between the stories tested and the stories that exist. */
export function coverageProblems(components, index) {
  const problems = [];
  for (const { id, prefix, stories } of components) {
    const actual = Object.values(index.entries)
      .filter((entry) => entry.type === "story" && entry.id.startsWith(prefix))
      .map((entry) => entry.id.slice(prefix.length));
    const expected = Object.keys(stories);
    for (const name of actual.filter((item) => !expected.includes(item)))
      problems.push(`${id}: story "${name}" has no expected behavior`);
    for (const name of expected.filter((item) => !actual.includes(item)))
      problems.push(`${id}: story "${name}" no longer exists`);
  }
  return problems;
}
