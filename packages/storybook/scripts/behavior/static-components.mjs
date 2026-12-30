/**
 * Components with no keyboard behavior of their own. Tab must pass them by, and
 * what they say must reach a screen reader. Controls in a story come from other
 * components, and must still work inside this one. See components.mjs for the
 * fields, and checkContent in interactions.mjs for `content`, `text`, `current`,
 * and `silent`.
 */
import { button, checkbox, field, link, noOverlay, noState, notInteractive } from "./controls.mjs";

const heading = (name, level) => ({ role: "heading", name, level });
const text = (...words) => ({ controls: [], text: words });
const silent = { controls: [], silent: true };
const STATUSES = [
  "default",
  "gray",
  "success",
  "warning",
  "error",
  "deep-purple",
  "purple",
  "light-blue",
  "yellow",
  "pink"
];
const ALL_BADGES = [...STATUSES, ...STATUSES, ...STATUSES];

const alert = (title, ...words) => ({
  controls: [],
  content: [{ role: "alert" }, { role: "heading", name: title }],
  text: [title, ...words]
});

const progress = (value) => ({
  controls: [],
  content: [{ role: "progressbar", name: "Upload progress", value }]
});

const table = (name, columns, cells) => ({
  controls: [],
  content: [
    { role: "table", name },
    ...columns.map((column) => ({ role: "columnheader", name: column })),
    ...cells.map((cell) => ({ role: "cell", name: cell }))
  ]
});

const breadcrumb = (links, page) => ({
  controls: [...links.map((name) => link(name)), link(page, { disabled: true })],
  content: [{ role: "navigation", name: "breadcrumb" }],
  current: page
});

const HEADER_TEXT =
  "Track all risk accounts and let the assistant draft outreach before contracts lapse.";
const HEADER_ACTIONS = ["Share", "Export", "New project"].map((name) => button(name));
const HEADER_LINKS = ["Workspace", "Projects"].map((name) => link(name));

export const staticComponents = [
  {
    id: "alert",
    prefix: "composite-alert--",
    notApplicable: { ...notInteractive("Alert"), ...noState("Alert") },
    stories: {
      default: alert("Heads up!", "You can add components to your app using the CLI."),
      destructive: alert("Something went wrong", "Your session has expired. Please log in again."),
      "title-only": alert("Saved successfully."),
      "long-content": alert("Before you continue")
    }
  },
  {
    id: "aspect-ratio",
    prefix: "primitives-aspectratio--",
    notApplicable: { ...notInteractive("AspectRatio"), ...noState("AspectRatio") },
    stories: { widescreen: text("16:9 content area"), square: text("1:1 content area") }
  },
  {
    id: "avatar",
    prefix: "primitives-avatar--",
    notApplicable: { ...notInteractive("Avatar"), ...noState("Avatar") },
    stories: {
      "with-image": { controls: [], content: [{ role: "image", name: "@shadcn" }] },
      "fallback-only": text("LU")
    }
  },
  {
    id: "badge",
    prefix: "primitives-badge--",
    notApplicable: { ...notInteractive("Badge"), ...noState("Badge") },
    stories: {
      playground: text("Label"),
      "variant-collection": text(...ALL_BADGES, ...ALL_BADGES),
      "without-dot": text("Label")
    }
  },
  {
    id: "breadcrumb",
    prefix: "composite-breadcrumb--",
    notApplicable: noOverlay("Breadcrumb"),
    stories: {
      default: breadcrumb(["Home", "Components"], "Breadcrumb"),
      "with-ellipsis": breadcrumb(["Home", "Components"], "Breadcrumb"),
      "small-viewport": breadcrumb(["Home"], "Current page")
    }
  },
  {
    id: "card",
    prefix: "composite-card--",
    notApplicable: { ...noOverlay("Card"), ...noState("Card") },
    stories: {
      default: {
        controls: [button("Cancel"), button("Deploy")],
        text: [
          "Create project",
          "Deploy your new project in one click.",
          "Card body content goes here."
        ]
      },
      "long-content": text("Terms and conditions")
    }
  },
  {
    id: "container",
    prefix: "layout-container--",
    notApplicable: { ...notInteractive("Container"), ...noState("Container") },
    stories: { playground: text('Content constrained to the "', "lg", '" max-width') }
  },
  {
    id: "empty-state",
    prefix: "composite-emptystate--",
    notApplicable: { ...noOverlay("EmptyState"), ...noState("EmptyState") },
    stories: {
      playground: text("No records yet", "Records will show up here once they're created."),
      "with-icon-and-action": {
        controls: [button("Create record")],
        text: ["No records yet", "Records will show up here once they're created."]
      }
    }
  },
  {
    id: "footer",
    prefix: "layout-footer--",
    notApplicable: { ...noOverlay("Footer"), ...noState("Footer") },
    stories: {
      playground: {
        controls: ["Privacy", "Terms", "Security"].map((name) => link(name)),
        content: [{ role: "contentinfo" }],
        text: ["Lumen Platform v4.0", "All systems normal"]
      },
      "status-tones": {
        controls: [],
        content: [{ role: "contentinfo" }, { role: "contentinfo" }, { role: "contentinfo" }],
        text: ["All systems normal", "Degraded performance", "Service outage"]
      }
    }
  },
  {
    id: "form-field",
    prefix: "composite-formfield--",
    kind: "field",
    notApplicable: noOverlay("FormField"),
    stories: {
      playground: {
        controls: [
          field("Work email *", {
            required: true,
            invalid: "false",
            description: "We'll only use this for account notifications."
          })
        ]
      },
      "with-error": {
        controls: [
          field("Work email *", {
            required: true,
            invalid: "true",
            description: "Enter a valid work email."
          })
        ],
        content: [{ role: "alert" }],
        text: ["Enter a valid work email."]
      }
    }
  },
  {
    id: "grid",
    prefix: "layout-grid--",
    notApplicable: { ...notInteractive("Grid"), ...noState("Grid") },
    stories: {
      playground: text("Cell 1", "Cell 2", "Cell 3", "Cell 4", "Cell 5", "Cell 6"),
      "responsive-columns": text("Cell 1", "Cell 2", "Cell 3", "Cell 4", "Cell 5", "Cell 6")
    }
  },
  {
    id: "icon",
    prefix: "primitives-icon--",
    // The only control is the search field of the "all icons" story.
    kind: "field",
    notApplicable: noOverlay("Icon"),
    stories: {
      playground: silent,
      "all-icons": {
        controls: [{ role: "searchbox", name: "Search icons by name" }],
        content: []
      }
    }
  },
  {
    id: "item",
    prefix: "composite-item--",
    notApplicable: { ...noOverlay("Item"), ...noState("Item") },
    stories: {
      default: {
        controls: [button("Edit")],
        text: ["Notification settings", "Manage how you receive notifications."]
      },
      muted: text("Read-only item", "This row uses the muted background variant."),
      group: {
        controls: [],
        content: [
          { role: "list" },
          { role: "listitem" },
          { role: "listitem" },
          { role: "listitem" }
        ],
        text: ["First item", "Second item", "Third item"]
      },
      "long-content": text("A fairly long title that may wrap onto a second line")
    }
  },
  {
    id: "kbd",
    prefix: "primitives-kbd--",
    notApplicable: { ...notInteractive("Kbd"), ...noState("Kbd") },
    stories: {
      default: text("Esc"),
      group: text("Ctrl", "+", "K"),
      "in-sentence": text("⌘", "K")
    }
  },
  {
    id: "kpi-card",
    prefix: "primitives-kpicard--",
    notApplicable: { ...notInteractive("KPICard"), ...noState("KPICard") },
    stories: {
      playground: text("Open renewals", "47", "▲ 12% this quarter"),
      row: text(
        ...["Open renewals", "47", "▲ 12% this quarter"],
        ...["At risk", "9", "▲ 3 flagged"],
        ...["Forecast ARR", "$4.2M", "83% confidence"]
      ),
      "without-delta": text("Open renewals", "47")
    }
  },
  {
    // Its stories show that the label names its field.
    id: "label",
    prefix: "primitives-label--",
    kind: "field",
    notApplicable: noOverlay("Label"),
    stories: {
      default: text("Email address"),
      "with-input": { controls: [field("Email address")] },
      "disabled-peer": { controls: [checkbox("Disabled option", { disabled: true })] }
    }
  },
  {
    id: "lumen-logo",
    prefix: "primitives-lumenlogo--",
    notApplicable: { ...notInteractive("LumenLogo"), ...noState("LumenLogo") },
    stories: {
      default: { controls: [], content: [{ role: "image", name: "Lumen" }] },
      large: { controls: [], content: [{ role: "image", name: "Lumen" }] },
      decorative: silent
    }
  },
  {
    id: "page-header",
    prefix: "composite-pageheader--",
    notApplicable: noOverlay("PageHeader"),
    stories: {
      playground: {
        // The order in the page, which is also the Tab order.
        controls: [...HEADER_LINKS, ...HEADER_ACTIONS],
        content: [{ role: "navigation", name: "Breadcrumb" }, heading("Renewal pipeline", 1)],
        text: [HEADER_TEXT],
        current: "Renewal pipeline"
      },
      "without-breadcrumbs": {
        controls: HEADER_ACTIONS,
        content: [heading("Renewal pipeline", 1)],
        text: [HEADER_TEXT]
      },
      "without-actions": {
        controls: HEADER_LINKS,
        content: [{ role: "navigation", name: "Breadcrumb" }, heading("Renewal pipeline", 1)],
        text: [HEADER_TEXT],
        current: "Renewal pipeline"
      }
    }
  },
  {
    id: "progress",
    prefix: "primitives-progress--",
    notApplicable: notInteractive("Progress"),
    stories: {
      default: progress(40),
      empty: progress(0),
      complete: progress(100),
      "small-viewport": progress(40)
    }
  },
  {
    id: "separator",
    prefix: "primitives-separator--",
    notApplicable: { ...notInteractive("Separator"), ...noState("Separator") },
    stories: {
      horizontal: { ...text("Section one", "Section two"), hidden: ["separator", "splitter"] },
      vertical: { ...text("Blog", "Docs", "Source"), hidden: ["separator", "splitter"] }
    }
  },
  {
    id: "skeleton",
    prefix: "primitives-skeleton--",
    notApplicable: {
      ...notInteractive("Skeleton"),
      "sr-name": "Skeleton is decorative; the loading region around it carries the message.",
      "sr-state": "Skeleton is decorative; the loading region around it is marked as busy."
    },
    stories: { default: silent, "card-layout": silent }
  },
  {
    id: "stack",
    prefix: "layout-stack--",
    notApplicable: { ...notInteractive("Stack"), ...noState("Stack") },
    stories: { playground: text("One", "Two", "Three"), column: text("One", "Two", "Three") }
  },
  {
    id: "table",
    prefix: "composite-table--",
    notApplicable: { ...notInteractive("Table"), ...noState("Table") },
    stories: {
      default: table(
        "A list of your recent invoices.",
        ["Invoice", "Status", "Method", "Amount"],
        [
          ...["INV001", "Paid", "Credit Card", "$250.00"],
          ...["INV002", "Pending", "PayPal", "$150.00"],
          ...["INV003", "Unpaid", "Bank Transfer", "$350.00"],
          ...["Total", "$750.00"]
        ]
      ),
      "selected-row": table(
        "Invoices",
        ["Invoice", "Status"],
        ["INV001", "Paid", "INV002", "Pending"]
      ),
      "empty-state": table("Invoices", ["Invoice", "Status"], ["No results."])
    }
  }
].map((component) => ({ kind: "button", ...component }));
