/**
 * Expected keyboard and accessibility tree behavior, story by story.
 *
 * `kind` picks the interaction in interactions.mjs. `stops` lists the controls
 * Tab reaches when that is not all of them.
 *
 * `viewport` replaces the default window size of 1280 by 720.
 *
 * `controls` lists every control in the order Tab reaches it, as the browser
 * exposes it to assistive technology. A control with `disabled: true` must be
 * exposed as disabled and skipped by Tab. Check ids match the manual protocol
 * in scripts/registry/accessibility.mjs. `notApplicable` gives the reason for
 * each automated check that cannot apply to a component.
 */
const button = (name, state = {}) => ({ role: "button", name, ...state });
const checkbox = (name, state = {}) => ({ role: "checkbox", name, checked: "false", ...state });

const toggle = (name, state = {}) => ({ role: "switch", name, checked: "false", ...state });
const radio = (name, state = {}) => ({ role: "radio", name, checked: "false", ...state });
const field = (name, state = {}) => ({ role: "textbox", name, ...state });
const section = (name, state = {}) => button(name, { expanded: false, ...state });
const noOverlay = (name) => ({
  "kbd-focus-return": `${name} has no overlay or removable content.`
});
const HOLIDAY = "Memorial Day - Office Closed";
const DUE = "Submission Due Tomorrow - 1:00 PM (EST)";
const WAGE = "Critical: Min Wage Violation";
const PAYROLL = "Payroll Submitted Successfully";

export const components = [
  {
    id: "button",
    prefix: "primitives-button--",
    kind: "button",
    notApplicable: { "kbd-focus-return": "Button has no overlay or removable content." },
    stories: {
      default: { controls: [button("Button")] },
      variants: {
        controls: [
          "Primary",
          "Accent (legacy)",
          "Secondary",
          "Outline",
          "Ghost",
          "Link",
          "Destructive",
          "Neutral",
          "Neutral Solid"
        ].map((name) => button(name))
      },
      sizes: { controls: ["Small", "Medium", "Large", "Extra Large"].map((name) => button(name)) },
      "icon-positions": {
        controls: ["Previous", "Next", "Add item"].map((name) => button(name))
      },
      disabled: { controls: [button("Button", { disabled: true })] }
    }
  },
  {
    id: "checkbox",
    prefix: "primitives-checkbox--",
    kind: "toggle",
    notApplicable: { "kbd-focus-return": "Checkbox has no overlay or removable content." },
    stories: {
      default: { controls: [checkbox("Accept terms")] },
      sizes: {
        controls: ["Small", "Medium (default)", "Large"].map((name) =>
          checkbox(name, { checked: "true" })
        )
      },
      "checked-by-default": { controls: [checkbox("Accept terms", { checked: "true" })] },
      // The story fixes `checked`, so Space cannot change it.
      indeterminate: { controls: [checkbox("Select all", { checked: "mixed" })], fixed: true },
      "error-state": { controls: [checkbox("Accept terms", { invalid: "true" })] },
      disabled: {
        controls: [
          checkbox("Accept terms", { disabled: true }),
          checkbox("Accept terms (checked)", { checked: "true", disabled: true })
        ]
      }
    }
  },
  {
    id: "dialog",
    prefix: "composite-dialog--",
    kind: "dialog",
    stories: {
      default: {
        controls: [button("Edit profile", { expanded: false })],
        dialog: {
          name: "Edit profile",
          description: "Make changes to your profile here. Click save when done.",
          controls: ["Cancel", "Save changes", "Close"].map((name) => button(name)),
          closedBy: ["Cancel", "Close"]
        }
      },
      "open-state": {
        controls: [button("Delete record")],
        dialog: {
          name: "Delete this record?",
          description: "This action can't be undone.",
          controls: ["Cancel", "Delete", "Close"].map((name) => button(name)),
          closedBy: ["Cancel", "Delete", "Close"]
        }
      }
    }
  },
  {
    id: "sheet",
    prefix: "composite-sheet--",
    kind: "dialog",
    stories: {
      right: {
        controls: [button("Open (right)", { expanded: false })],
        dialog: {
          name: "Edit profile",
          description: "Make changes to your profile here. Click save when done.",
          controls: ["Close", "Cancel", "Save changes"].map((name) => button(name)),
          closedBy: ["Close"]
        }
      },
      left: {
        controls: [button("Open (left)", { expanded: false })],
        dialog: { name: "Navigation", controls: [button("Close")], closedBy: ["Close"] }
      },
      bottom: {
        controls: [button("Open (bottom)", { expanded: false })],
        dialog: { name: "Quick actions", controls: [button("Close")], closedBy: ["Close"] }
      },
      "open-state": {
        controls: [button("Delete record")],
        dialog: {
          name: "Delete this record?",
          description: "This action can't be undone.",
          controls: ["Close", "Cancel", "Delete"].map((name) => button(name)),
          closedBy: ["Close", "Cancel", "Delete"]
        }
      }
    }
  },
  {
    id: "radio-group",
    prefix: "composite-radiogroup--",
    kind: "radio",
    notApplicable: noOverlay("RadioGroup"),
    stories: {
      default: {
        controls: [
          radio("Default"),
          radio("Comfortable", { checked: "true" }),
          radio("Compact (disabled)", { disabled: true })
        ],
        stops: ["Comfortable"],
        group: "Density"
      }
    }
  },
  {
    id: "switch",
    prefix: "primitives-switch--",
    kind: "toggle",
    notApplicable: noOverlay("Switch"),
    stories: {
      default: { controls: [toggle("Toggle setting")] },
      "checked-by-default": { controls: [toggle("Toggle setting", { checked: "true" })] },
      disabled: { controls: [toggle("Toggle setting", { disabled: true })] }
    }
  },
  {
    id: "input",
    prefix: "primitives-input--",
    kind: "field",
    notApplicable: noOverlay("Input"),
    stories: {
      default: { controls: [field("Email")] },
      sizes: { controls: ["Small", "Medium (default)", "Large"].map((name) => field(name)) },
      "search-variant": { controls: ["Search…", "Search…", "Search…"].map((name) => field(name)) },
      "error-state": { controls: [field("Email", { invalid: "true", value: "invalid@" })] },
      disabled: { controls: [field("Email", { disabled: true })] },
      // Chromium exposes a file input as its own button.
      "file-type": { controls: [button("Choose File")] }
    }
  },
  {
    id: "input-group",
    prefix: "composite-inputgroup--",
    kind: "input-group",
    notApplicable: noOverlay("InputGroup"),
    stories: {
      default: { controls: [field("Search...")] },
      "with-button": { controls: [field("Email address"), button("Send")] },
      "with-text": { controls: [field("example.com")] },
      textarea: { controls: [field("Type a message..."), button("Send")], multiline: true },
      disabled: { controls: [field("Disabled", { disabled: true })] },
      invalid: { controls: [field("you@example.com", { invalid: "true", value: "not-an-email" })] }
    }
  },
  {
    id: "textarea",
    prefix: "primitives-textarea--",
    kind: "field",
    notApplicable: noOverlay("Textarea"),
    stories: {
      default: { controls: [field("Type your message here.")], multiline: true },
      "error-state": {
        controls: [
          field("Type your message here.", { invalid: "true", value: "This text is too short." })
        ],
        multiline: true
      },
      disabled: { controls: [field("Type your message here.", { disabled: true })] },
      "with-value": {
        controls: [
          field("Type your message here.", {
            value: "This is some pre-filled content in the textarea."
          })
        ],
        multiline: true
      },
      "small-viewport": { controls: [field("Type your message here.")], multiline: true }
    }
  },
  {
    id: "accordion",
    prefix: "composite-accordion--",
    kind: "accordion",
    stories: {
      default: {
        controls: ["What is Lumen?", "Is it accessible?", "Does it support dark mode?"].map(
          (name) => section(name)
        )
      },
      "multiple-open": {
        controls: [
          section("First section", { expanded: true }),
          section("Second section", { expanded: true }),
          section("Third section")
        ]
      },
      "disabled-item": {
        controls: [
          section("Available section"),
          section("Unavailable section (disabled)", { disabled: true })
        ]
      },
      "long-content": { controls: [section("Terms and conditions", { expanded: true })] },
      "small-viewport": {
        controls: ["A somewhat long question that wraps", "Second question"].map((name) =>
          section(name)
        )
      }
    }
  },
  {
    id: "tooltip",
    prefix: "primitives-tooltip--",
    kind: "tooltip",
    stories: {
      default: { controls: [button("Hover me")], tooltip: "Add to library" },
      "open-by-default": {
        controls: [button("Hover me")],
        tooltip: "Shown open by default for visual review."
      }
    }
  },
  {
    // `toasts` lists the titles that each control shows.
    id: "toast",
    prefix: "composite-toast--",
    kind: "toast",
    stories: {
      playground: {
        controls: ["info", "warning", "error", "success", "neutral"].map((tone) =>
          button(`Trigger ${tone}`)
        ),
        toasts: [[HOLIDAY], [DUE], [WAGE], [PAYROLL], [PAYROLL]]
      },
      "all-tones": {
        controls: [button("Show all five tones")],
        toasts: [[HOLIDAY, DUE, WAGE, PAYROLL, PAYROLL]],
        // As at 200% zoom: the stack is taller than the window on every system.
        viewport: { width: 640, height: 360 }
      },
      "pause-on-hover": {
        controls: [button("Trigger a pausable toast")],
        toasts: [["Hover or focus me"]],
        realTime: true
      },
      solid: {
        controls: [button("Trigger a solid celebration toast")],
        toasts: [["Files uploaded!"]]
      },
      "manual-dismiss": {
        controls: [button("Trigger a dismissible toast")],
        toasts: [["Dismiss me early"]]
      }
    }
  }
];
