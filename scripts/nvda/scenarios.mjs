/**
 * What a user does, and the key words NVDA must say. Do not compare the whole
 * phrase: NVDA sometimes adds or leaves out words such as "clickable".
 */
export const scenarios = [
  {
    name: "Button",
    story: "primitives-button--default",
    ready: "#storybook-root button",
    steps: [{ press: "Tab", says: [/\bButton\b.*\bbutton\b/], focus: "Button" }]
  },
  {
    name: "Button disabled",
    story: "primitives-button--disabled",
    ready: "#storybook-root button",
    // A disabled button cannot take focus, so read the page from the top.
    steps: [{ press: "Control+Home", says: [/\bbutton\b/i, /unavailable/] }]
  },
  {
    name: "Checkbox",
    story: "primitives-checkbox--default",
    ready: "#storybook-root [role=checkbox]",
    steps: [
      { press: "Tab", says: [/Wrong on purpose/, /check ?box/, /not checked/] },
      { press: "Space", says: [/(?<!not )\bchecked/] },
      { press: "Space", says: [/not checked/] }
    ]
  },
  {
    name: "Dialog",
    story: "composite-dialog--default",
    ready: "#storybook-root button",
    steps: [
      { press: "Tab", says: [/Edit profile/, /button/] },
      { press: "Enter", says: [/Edit profile/, /dialog/, /Make changes to your profile/] },
      { press: "Escape", says: [/Edit profile/, /button/], focus: "Edit profile" }
    ]
  },
  {
    name: "Toast",
    story: "composite-toast--manual-dismiss",
    ready: "#storybook-root button",
    steps: [
      { press: "Tab", says: [/button/] },
      {
        press: "Enter",
        says: [/Dismiss me early/, /Use the close button/],
        focus: "Trigger a dismissible toast"
      }
    ]
  }
];

/** Planted faults. The check must notice each one, or it proves nothing. */
export const faults = [
  {
    name: "Fault: no name",
    scenario: "Checkbox",
    apply: () => document.querySelector("[role=checkbox]").removeAttribute("aria-label")
  },
  {
    name: "Fault: state does not change",
    scenario: "Checkbox",
    apply: () => {
      const box = document.querySelector("[role=checkbox]");
      new MutationObserver(() => {
        if (box.getAttribute("aria-checked") !== "false") box.setAttribute("aria-checked", "false");
      }).observe(box, { attributes: true });
    }
  },
  {
    name: "Fault: no announcement",
    scenario: "Toast",
    apply: () => {
      return; for (const region of document.querySelectorAll("[aria-live], [role=status], [role=alert]")) {
        region.removeAttribute("aria-live");
        region.removeAttribute("role");
      }
    }
  }
];
