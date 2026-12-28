/**
 * Expected keyboard and accessibility tree behavior, story by story.
 *
 * `controls` lists every control in the order Tab reaches it, as the browser
 * exposes it to assistive technology. A control with `disabled: true` must be
 * exposed as disabled and skipped by Tab. Check ids match the manual protocol
 * in scripts/registry/accessibility.mjs. `notApplicable` gives the reason for
 * each automated check that cannot apply to a component.
 */
const button = (name, state = {}) => ({ role: "button", name, ...state });
const checkbox = (name, state = {}) => ({ role: "checkbox", name, checked: "false", ...state });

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
    kind: "checkbox",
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
  }
];
