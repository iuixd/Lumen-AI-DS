/** Rules for the behavior check that need no browser. */

/**
 * Contrast between the focused and unfocused look. For a ring drawn on the page
 * this is WCAG 1.4.11 (AA). For a border that only changes color it is stricter
 * than AA: it is the change that 2.4.13 (AAA) asks for.
 */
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

/** Roles a user can operate. A story must list every one that it exposes. */
const INTERACTIVE = new Set(
  "button link checkbox radio switch textbox searchbox combobox listbox option slider spinbutton tab menuitem menuitemcheckbox menuitemradio treeitem".split(
    " "
  )
);

/** Controls the browser exposes that the expectations do not mention. */
export function unexpectedControls(nodes, controls) {
  const expected = new Set(controls.map(({ role }) => role));
  return nodes.filter(({ role }) => INTERACTIVE.has(role) && !expected.has(role));
}

/** Components without expectations, and expectations without a component. */
export function untestedProblems(ids, tested) {
  return [
    ...ids
      .filter((id) => !tested.includes(id))
      .map((id) => `${id}: has no expected behavior in scripts/behavior/`),
    ...tested
      .filter((id) => !ids.includes(id))
      .map((id) => `${id}: is not a component with a user interface`)
  ];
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

/**
 * Results per component across its stories and themes, for the committed
 * record. A check fails when it fails anywhere.
 */
export function summarize(components, results) {
  return Object.fromEntries(
    components.map(({ id, notApplicable = {}, stories }) => {
      const checks = {};
      for (const result of results.filter((item) => item.component === id))
        for (const [check, value] of Object.entries(result.checks))
          if (checks[check]?.result !== "fail") checks[check] = { result: value };
      for (const [check, notes] of Object.entries(notApplicable))
        checks[check] ??= { result: "not-applicable", notes };
      const sorted = Object.entries(checks).sort(([a], [b]) => a.localeCompare(b));
      return [id, { stories: Object.keys(stories).length, checks: Object.fromEntries(sorted) }];
    })
  );
}

/** Automated checks that a component neither ran nor explains. */
export function missingChecks(record, required) {
  return Object.entries(record).flatMap(([id, { checks }]) =>
    required
      .filter((check) => !checks[check])
      .map((check) => `${id}: ${check} was not checked, and has no notApplicable reason`)
  );
}
