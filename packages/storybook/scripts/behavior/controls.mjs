/** Short ways to write an expected control, as the browser exposes it. */
export const button = (name, state = {}) => ({ role: "button", name, ...state });
export const link = (name, state = {}) => ({ role: "link", name, ...state });
export const checkbox = (name, state = {}) => ({
  role: "checkbox",
  name,
  checked: "false",
  ...state
});
export const toggle = (name, state = {}) => ({ role: "switch", name, checked: "false", ...state });
export const radio = (name, state = {}) => ({ role: "radio", name, checked: "false", ...state });
export const field = (name, state = {}) => ({ role: "textbox", name, ...state });
export const section = (name, state = {}) => button(name, { expanded: false, ...state });

export const noOverlay = (name) => ({
  "kbd-focus-return": `${name} has no overlay or removable content.`
});

/** Reasons for a component that cannot be operated. */
export const notInteractive = (name) => ({
  ...noOverlay(name),
  "kbd-operate": `${name} has nothing to operate.`,
  "kbd-focus-visible": `${name} takes no focus.`
});
export const noState = (name) => ({ "sr-state": `${name} has no state to expose.` });
