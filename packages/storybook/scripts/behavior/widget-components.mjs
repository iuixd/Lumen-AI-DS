/**
 * Components with their own key patterns, and large ones made of others. The
 * keys for each `kind` are in widgets.mjs. See components.mjs for the fields.
 */
import {
  button,
  field,
  link,
  noOverlay,
  noState,
  notInteractive,
  radio,
  toggle
} from "./controls.mjs";

const tab = (name, state = {}) => ({ role: "tab", name, selected: false, ...state });
const slider = (name, value, state = {}) => ({ role: "slider", name, value, ...state });
const option = (name, state = {}) => ({ role: "option", name, selected: false, ...state });
const item = (name, state = {}) => ({ role: "menuitem", name, ...state });
const checkItem = (name, checked = "false") => ({ role: "menuitemcheckbox", name, checked });
const radioItem = (name, checked = "false") => ({ role: "menuitemradio", name, checked });
const pressed = (name, state = {}) => button(name, { pressed: "false", ...state });
const menuButton = (name, state = {}) => button(name, { popup: "menu", ...state });
const heading = (name) => ({ role: "heading", name });
const text = (...words) => ({ controls: [], text: words });
const numbered = (name, count) => Array.from({ length: count }, (_, at) => `${name} ${at + 1}`);

const on = { pressed: "true" };
const checked = { checked: "true" };
const disabled = { disabled: true };

/* Choices */

const radioGroups = (...groups) => ({
  controls: groups.flatMap(({ options, selected }) =>
    options.map((name) => radio(name, name === selected ? checked : {}))
  ),
  content: groups.map(({ name }) => ({ role: "radiogroup", name })),
  stops: groups.map(({ selected }) => selected),
  groups
});
const tone = radioGroups({
  name: "Tone",
  options: ["Formal", "Neutral", "Friendly", "Concise"],
  selected: "Neutral"
});
const chipStates = {
  kind: "button",
  controls: [pressed("Default"), pressed("Selected", on), pressed("Disabled", disabled)],
  // A disabled chip stays reachable, so its label can still be read.
  stops: ["Default", "Selected", "Disabled"]
};
const toolbar = (name, ...controls) => ({
  controls,
  content: [{ role: "toolbar", name }],
  stops: [controls[0].name]
});

/* Menus */

const records = numbered("Record", 20).map((name) => item(name));
const dropdown = (opener, name, items, state = {}) => ({
  controls: [menuButton(opener, { expanded: false })],
  menus: [{ opener, name, items }],
  ...state
});
const AI_ACTIONS = ["AI Summarize", "AI Rewrite", "AI Fix Grammar", "AI Translate"].map((name) =>
  item(name)
);
const MORE_AI = "More AI actions";
const splits = (...names) => names.flatMap((name) => [button(name), menuButton(MORE_AI)]);
const aiMenu = (at, items = AI_ACTIONS) => ({ at, opener: MORE_AI, name: MORE_AI, items });
/** SplitButton opens no menu itself: the product does. */
const splitButtons = (more, ...names) => ({
  controls: names.flatMap((name) => [button(name), menuButton(more)]),
  menus: []
});
const menubar = (...menus) => ({
  controls: menus.map(({ opener }) => item(opener, { expanded: false, popup: "menu" })),
  content: [{ role: "menubar" }],
  stops: [menus[0].opener],
  menus: menus.map((menu) => ({ name: menu.opener, ...menu }))
});

/* Command */

const COMMAND = "Command menu";
const command = (options, query, value) => ({
  controls: [{ role: "combobox", name: COMMAND, expanded: true, value }, ...options],
  content: [{ role: "listbox", name: "Suggestions" }],
  stops: [COMMAND],
  query
});
const first = (name) => option(name, { selected: true });

/* Calendar: June 2026, with the 15th as today. */

const NOW = "2026-06-15T12:00:00";
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = { 4: "May", 5: "June", 6: "July" };
const ordinal = (day) =>
  `${day}${day > 10 && day < 14 ? "th" : (["th", "st", "nd", "rd"][day % 10] ?? "th")}`;
/** How a day of June reads: 0 is May 31st, 31 is July 1st. */
const day = (number, selected = false) => {
  const date = new Date(2026, 5, number);
  const name = `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${ordinal(date.getDate())}, 2026`;
  return `${number === 15 ? "Today, " : ""}${name}${selected ? ", selected" : ""}`;
};
const MONTH_BUTTONS = ["Go to the Previous Month", "Go to the Next Month"];
const calendar = ({ isSelected = () => false, isDisabled = () => false, days, chosen }) => ({
  now: NOW,
  controls: [
    ...MONTH_BUTTONS.map((name) => button(name)),
    ...Array.from({ length: 35 }, (_, number) =>
      button(day(number, isSelected(number)), { disabled: isDisabled(number) })
    )
  ],
  content: [{ role: "grid", name: "June 2026" }],
  stops: [...MONTH_BUTTONS, day(15, isSelected(15))],
  days: days.map(([key, number]) => [key, day(number, isSelected(number))]),
  chosen: day(chosen, true)
});

/* Data table */

const COLUMNS = ["Invoice", "Customer", "Amount", "Status"];
const INVOICES = ["INV-1001", "INV-1002", "INV-1003"];
const invoices = [
  { role: "table", name: "Invoices" },
  ...COLUMNS.map((name) => ({ role: "columnheader", name }))
];

/* Files */

const FILES = [
  "msa-2026-northwind.pdf",
  "sow-amendment-03.pdf",
  "vendor-agreement.pdf",
  "signature-page.png",
  "stamp.jpg"
];
const remove = FILES.map((name) => button(`Remove ${name}`));
const files = (title, ...controls) => ({ controls, content: [heading(title)] });
const upload = (title = "Start by uploading 20+ files", state = {}) => ({
  // The file input fills no space; the box around it shows the focus.
  indicator: '[data-testid="file-upload-zone"]',
  controls: [button("Upload files", state)],
  content: [heading(title)]
});

/* Navigation and shell */

const nav = (inbox, last) => ({
  controls: [
    ...["Home", inbox, "Projects", "Agents", "Data", "Reports", "Members", "Billing"].map((name) =>
      link(name)
    ),
    link("Audit log"),
    button(last)
  ],
  content: ["Primary", "Admin"].map((name) => ({ role: "navigation", name })),
  current: "Projects"
});
const composer = [field("Message"), button("Send message")];
const chat = (...names) => ({
  controls: [...names.map((name) => button(name)), ...composer],
  content: [{ role: "log", name: "Conversation" }]
});
const FOLLOW_UPS = [
  "Draft outreach emails for all three",
  "What changed since last quarter?",
  "Show usage trend"
];

const CODE = "Copy code";
const code = (name, state = {}) => ({
  controls: [button(CODE)],
  content: [{ role: "group", name: `${name} code` }],
  ...state
});
const EMPTY = {
  controls: [button("New project")],
  content: [{ role: "region", name: "No projects yet" }]
};
const loading = (...names) => ({
  controls: [],
  content: names.map((name) => ({ role: "status", name }))
});
const FAILED = { controls: [button("Try again")], content: [{ role: "alert" }] };

const more = "1 more section";
const response = (first, ...rest) => ({
  controls: [
    ...first,
    ...rest.map((name) => button(name)),
    ...[FOLLOW_UPS[0], "Copy response", "Regenerate response"].map((name) => button(name))
  ],
  keepsFocus: ["Copy response", "Regenerate response"]
});
const fullResponse = response([
  button(CODE),
  button(`Multi-part response ${more}`, { expanded: false })
]);
fullResponse.expands = [`Multi-part response ${more}`];
fullResponse.content = [{ role: "table" }, { role: "group", name: "sql code" }];

const CAPABILITIES = [
  "AI Summarize",
  "AI Draft",
  "AI Rewrite",
  "AI Improve Writing",
  "AI Fix Grammar",
  "AI Translate",
  "AI Explain Data",
  "AI Generate Report",
  "AI Extract Info",
  "AI Find Insights",
  "AI Compare",
  "AI Forecast",
  "AI Auto-Triage",
  "AI Suggest Next Step",
  "AI Auto-Reply",
  "AI Automate",
  "AI Classify",
  "AI Assign",
  "Ask AI",
  "AI Explain",
  "AI Find Answer",
  "AI Search",
  "AI Cite Sources",
  "AI Related Content"
];
const iconSizes = ["sm", "md", "lg", "xl"].map((size) => button(`AI action, ${size}`));

const links = (...names) => names.map((name) => link(name));
const PAGE_ACTIONS = ["Share", "Export", "New project"].map((name) => button(name));
const FOOTER = links("Privacy", "Terms", "Security");
/** Each shell story runs at the size it is made for. */
const shell = (viewport, content) => {
  const story = (theme) => {
    const header = [toggle("Toggle dark theme", theme), button("Notifications")];
    return { viewport, ...content(header) };
  };
  return { light: story({}), dark: story(checked) };
};
const desktop = shell({ width: 1440, height: 900 }, (header) => {
  const start = [
    { role: "searchbox", name: "Type your question" },
    ...header,
    ...nav("Inbox 5", "Collapse").controls,
    ...links("Workspace", "Projects"),
    ...PAGE_ACTIONS
  ];
  const end = [button("Review draft"), button("Show sources"), ...composer, ...FOOTER];
  return {
    controls: [...start, ...end],
    stops: [...start, { name: "Resize assistant panel" }, ...end].map(({ name }) => name),
    content: [
      { role: "banner" },
      { role: "main" },
      { role: "separator", name: "Resize assistant panel" },
      { role: "log", name: "Conversation" },
      { role: "contentinfo" }
    ]
  };
});
const tablet = shell({ width: 768, height: 1024 }, (header) => ({
  controls: [
    ...nav("Inbox", "Expand navigation").controls,
    ...header,
    ...links("Workspace", "Projects"),
    ...PAGE_ACTIONS,
    ...FOOTER
  ],
  content: [{ role: "banner" }, { role: "main" }, { role: "contentinfo" }]
}));
const mobile = shell({ width: 390, height: 844 }, (header) => ({
  controls: [
    button("Open navigation"),
    ...header,
    link("Projects"),
    ...PAGE_ACTIONS,
    ...links("Home", "Inbox", "Projects", "Agents", "Reports")
  ],
  content: [{ role: "banner" }, { role: "main" }]
}));

export const widgetComponents = [
  {
    id: "tabs",
    prefix: "composite-tabs--",
    kind: "tabs",
    notApplicable: noOverlay("Tabs"),
    stories: {
      default: {
        controls: [tab("Account", { selected: true }), tab("Password"), tab("Disabled", disabled)],
        content: [
          { role: "tablist", name: "Settings" },
          { role: "tabpanel", name: "Account" }
        ],
        // The selected tab, then its panel.
        stops: ["Account", "Account"],
        panels: { Account: "Account settings go here.", Password: "Password settings go here." }
      }
    }
  },
  {
    id: "slider",
    prefix: "primitives-slider--",
    kind: "slider",
    notApplicable: noOverlay("Slider"),
    stories: {
      default: { controls: [slider("Volume", 50)], max: 100 },
      disabled: { controls: [slider("Volume", 50, disabled)] },
      range: {
        controls: [slider("Lowest price", 25), slider("Highest price", 75)],
        content: [{ role: "group", name: "Price range" }]
      },
      "small-viewport": { controls: [slider("Volume", 50)], max: 100 }
    }
  },
  {
    id: "segmented-control",
    prefix: "primitives-segmentedcontrol--",
    kind: "radio-groups",
    notApplicable: noOverlay("Segmented control"),
    stories: {
      playground: tone,
      "tone-selector": tone,
      sizes: radioGroups(
        ...["sm", "md", "lg"].map((size) => ({
          name: `Model, ${size}`,
          options: ["Fast", "Balanced", "Thorough"],
          selected: "Balanced"
        }))
      ),
      disabled: {
        controls: [
          radio("Formal", disabled),
          radio("Neutral", { ...checked, ...disabled }),
          radio("Friendly", disabled)
        ],
        groups: []
      },
      "controlled-example": tone
    }
  },
  {
    id: "toggle-group",
    prefix: "composite-togglegroup--",
    kind: "toolbar",
    notApplicable: noOverlay("Toggle group"),
    stories: {
      multiple: toolbar(
        "Text style",
        ...["Toggle bold", "Toggle italic", "Toggle underline"].map((name) => pressed(name))
      ),
      single: {
        kind: "radio-groups",
        select: "Space",
        ...radioGroups({
          name: "Alignment",
          options: ["Align left", "Align center", "Align right"],
          selected: "Align left"
        })
      },
      outline: toolbar("Text style", pressed("Toggle bold"), pressed("Toggle italic")),
      "disabled-item": toolbar(
        "Text style",
        pressed("Toggle bold"),
        pressed("Toggle italic", disabled)
      )
    }
  },
  {
    id: "choice-chip",
    prefix: "primitives-choicechip--",
    kind: "toggle",
    notApplicable: noOverlay("Choice chip"),
    stories: {
      playground: { kind: "button", controls: [pressed("Small")] },
      states: chipStates,
      "toggle-group": {
        controls: [
          pressed("AI Summarize", on),
          pressed("AI Explain Data", on),
          pressed("AI Translate"),
          pressed("AI Find Insights"),
          pressed("AI Auto-Reply"),
          pressed("AI Cite Sources", on)
        ]
      },
      "single-choice-group": {
        kind: "button",
        controls: [pressed("Small"), pressed("Medium", on), pressed("Large")]
      }
    }
  },
  {
    id: "filter-chip",
    prefix: "primitives-filterchip--",
    kind: "toggle",
    notApplicable: noOverlay("Filter chip"),
    stories: {
      playground: { kind: "button", controls: [pressed("Status")] },
      states: chipStates,
      interactive: { controls: [pressed("Status")] }
    }
  },
  {
    id: "popover",
    prefix: "composite-popover--",
    kind: "popover",
    stories: Object.fromEntries(
      [
        ["default", "Open popover", "Example", false],
        ["open-by-default", "Dimensions", "Dimensions", true],
        ["long-content", "Terms", "Terms", true],
        ["small-viewport", "Open", "Example", true]
      ].map(([story, opener, panel, expanded]) => [
        story,
        { controls: [button(opener, { expanded, popup: "dialog" })], panel }
      ])
    )
  },
  {
    id: "hover-card",
    prefix: "composite-hovercard--",
    kind: "hover-card",
    notApplicable: noState("Hover card"),
    stories: {
      default: { controls: [link("@lumen")], card: "The Lumen AI Design System" },
      "open-by-default": { controls: [link("@lumen")], card: "Shown open by default" },
      "long-content": { controls: [link("Read more")], card: "demonstrating a hover card" }
    }
  },
  {
    id: "input-otp",
    prefix: "primitives-inputotp--",
    kind: "code",
    notApplicable: noOverlay("One-time code input"),
    stories: {
      default: { controls: [field("One-time code")], length: 6, indicator: "[data-active=true]" },
      disabled: { controls: [field("One-time code", disabled)] },
      "with-value": {
        controls: [field("One-time code", { value: "123" })],
        length: 4,
        indicator: "[data-active=true]"
      }
    }
  },
  {
    id: "select",
    prefix: "primitives-select--",
    kind: "select",
    stories: Object.fromEntries(
      [
        [
          "default",
          {},
          { options: [option("Apple"), option("Banana"), option("Orange (disabled)", disabled)] }
        ],
        ["disabled", disabled, { options: [] }],
        ["open-state", {}, { options: [option("Apple"), option("Banana")], startsOpen: true }]
      ].map(([story, state, rest]) => [
        story,
        {
          controls: [
            {
              role: "combobox",
              name: "Fruit",
              value: "Select a fruit",
              expanded: false,
              popup: "listbox",
              ...state
            }
          ],
          ...rest
        }
      ])
    )
  },
  {
    id: "dropdown-menu",
    prefix: "composite-dropdownmenu--",
    kind: "menus",
    stories: {
      default: dropdown("Open menu", "Open menu", [
        item("Profile ⇧⌘P"),
        item("Billing"),
        item("Settings (disabled)", disabled),
        item("Log out")
      ]),
      "checkbox-items": dropdown(
        "View",
        "View",
        [checkItem("Status Bar", "true"), checkItem("Activity Bar")],
        { startsOpen: true }
      ),
      "radio-items": dropdown(
        "Panel position",
        "Panel position",
        [radioItem("Top"), radioItem("Bottom", "true"), radioItem("Right")],
        { startsOpen: true }
      ),
      "long-content": dropdown("All records", "All records", records, { startsOpen: true })
    }
  },
  {
    id: "context-menu",
    prefix: "composite-contextmenu--",
    kind: "menus",
    stories: {
      default: {
        controls: [],
        stops: ["Right-click here"],
        text: ["Right-click here"],
        menus: [
          {
            opener: "Right-click here",
            name: "",
            keys: ["Shift+F10", "ContextMenu"],
            items: [item("Back ⌘["), item("Forward"), item("Reload (disabled)", disabled)]
          }
        ]
      }
    }
  },
  {
    id: "split-button",
    prefix: "composite-splitbutton--",
    kind: "menus",
    stories: {
      playground: splitButtons("More save options", "Save changes"),
      "all-variants": splitButtons(
        "More save options",
        "Primary",
        "Raised",
        "Secondary",
        "Outline"
      ),
      sizes: splitButtons("More save options", "Small", "Medium", "Large"),
      pill: splitButtons("More save options", "Primary", "Raised", "Secondary", "Outline"),
      "with-icon": splitButtons("More create options", "Create", "Create"),
      loading: {
        controls: Array.from({ length: 4 }, () => [
          button("Saving", disabled),
          menuButton("More save options")
        ]).flat(),
        menus: []
      },
      ai: {
        controls: splits("AI Draft", "AI Summarize", "Generating..."),
        menus: [1, 3, 5].map((at) => aiMenu(at))
      },
      disabled: {
        controls: Array.from({ length: 4 }, () => [
          button("Save changes", disabled),
          menuButton("More save options", disabled)
        ]).flat(),
        menus: []
      }
    }
  },
  {
    id: "menubar",
    prefix: "composite-menubar--",
    kind: "menubar",
    stories: {
      default: {
        ...menubar(
          {
            opener: "File",
            items: [
              item("New Tab ⌘T"),
              item("New Window ⌘N"),
              item("Share"),
              item("Print (disabled)", disabled)
            ]
          },
          { opener: "Edit", items: [item("Undo"), item("Redo")] },
          {
            opener: "View",
            items: [checkItem("Show Status Bar", "true"), checkItem("Show Activity Bar")]
          }
        ),
        submenu: { opener: "Share", items: ["Email link", "Copy link"] }
      },
      "radio-group-items": menubar({
        opener: "Profiles",
        items: [radioItem("Andy"), radioItem("Benoit", "true"), radioItem("Luis")]
      }),
      "long-content": menubar({ opener: "Records", items: records })
    }
  },
  {
    id: "navigation-menu",
    prefix: "composite-navigationmenu--",
    kind: "navigation",
    stories: {
      default: {
        controls: [button("Products", { expanded: false }), link("Docs")],
        content: [{ role: "navigation", name: "Main" }],
        sections: [{ at: 0, opener: "Products", links: ["Design tokens", "Components"] }]
      }
    }
  },
  {
    id: "command",
    prefix: "composite-command--",
    kind: "command",
    stories: {
      default: command(
        [
          first("Search records"),
          option("Create new item"),
          option("Open settings ⌘S"),
          option("Delete workspace (disabled)", disabled)
        ],
        { text: "create", finds: ["Create new item"] }
      ),
      "selected-state": command(
        [first("Search records"), option("Create new item"), option("Open settings")],
        { text: "open", finds: ["Open settings"] }
      ),
      "disabled-item": command(
        [first("Available action"), option("Unavailable action", disabled)],
        { text: "unavail", finds: ["Unavailable action"] }
      ),
      "empty-state": {
        ...command([], { text: "zzz", finds: [], message: "No results found." }, "no matches"),
        text: ["No results found."]
      },
      "long-content": command(
        numbered("Record", 20).map((name, at) => option(name, { selected: at === 0 })),
        { text: "record 20", finds: ["Record 20"] }
      ),
      "open-in-dialog": {
        kind: "dialog",
        controls: [button("Open command palette (⌘K)")],
        dialog: {
          name: COMMAND,
          controls: [
            { role: "combobox", name: COMMAND, expanded: true },
            first("Search records"),
            option("Create new item"),
            option("Open settings"),
            button("Close")
          ],
          stops: [COMMAND, "Close"],
          closedBy: ["Close"]
        }
      },
      "small-viewport": command([first("Search records"), option("Create new item")], {
        text: "create",
        finds: ["Create new item"]
      })
    }
  },
  {
    id: "calendar",
    prefix: "composite-calendar--",
    kind: "calendar",
    notApplicable: noOverlay("Calendar"),
    stories: {
      default: calendar({
        isSelected: (number) => number === 15,
        // PageDown goes to July 14th, and PageUp back.
        days: [
          ["ArrowRight", 16],
          ["ArrowDown", 23],
          ["ArrowLeft", 22],
          ["ArrowUp", 15],
          ["Home", 14],
          ["End", 20],
          ["ArrowUp", 13],
          ["PageDown", 43],
          ["PageUp", 13]
        ],
        chosen: 13
      }),
      "range-selected": calendar({
        isSelected: (number) => number >= 15 && number <= 20,
        days: [
          ["ArrowRight", 16],
          ["ArrowDown", 23]
        ],
        chosen: 23
      }),
      "disabled-dates": calendar({
        isDisabled: (number) => number < 15,
        days: [
          ["ArrowRight", 16],
          ["ArrowDown", 23],
          ["End", 27]
        ],
        chosen: 27
      })
    }
  },
  {
    id: "carousel",
    prefix: "composite-carousel--",
    kind: "carousel",
    stories: Object.fromEntries(
      [
        ["default", 5],
        ["vertical", 4]
      ].map(([story, slides]) => [
        story,
        {
          slides,
          controls: [button("Previous slide", disabled), button("Next slide")],
          content: [
            { role: "region", name: "Examples" },
            ...Array.from({ length: slides }, (_, at) => ({
              role: "group",
              name: `${at + 1} of ${slides}`
            }))
          ]
        }
      ])
    )
  },
  {
    id: "resizable",
    prefix: "composite-resizable--",
    kind: "splitter",
    notApplicable: noOverlay("Resizable"),
    stories: Object.fromEntries(
      [
        ["default", { "Resize One": 50 }],
        ["with-handle-grip", { "Resize One": 50 }],
        ["vertical", { "Resize Header": 25 }],
        ["three-panels", { "Resize Sidebar": 20, "Resize Inspector": 70 }]
      ].map(([story, handles]) => [
        story,
        {
          controls: Object.entries(handles).map(([name, value]) => ({
            role: "separator",
            name,
            value
          })),
          vertical: story === "vertical"
        }
      ])
    )
  },
  {
    id: "scroll-area",
    prefix: "primitives-scrollarea--",
    kind: "scroll",
    notApplicable: { ...noOverlay("Scroll area"), ...noState("Scroll area") },
    stories: {
      vertical: {
        controls: [],
        content: [{ role: "group", name: "Tags" }],
        text: ["Tag 1", "Tag 40"],
        stops: ["Tags"],
        scroll: { key: "ArrowDown", edge: "scrollTop" }
      },
      horizontal: {
        controls: [],
        content: [{ role: "group", name: "Items" }],
        stops: ["Items"],
        scroll: { key: "ArrowRight", edge: "scrollLeft" }
      },
      "small-viewport": {
        controls: [],
        content: [{ role: "group", name: "Tags" }],
        text: ["Tag 1", "Tag 15"],
        stops: ["Tags"],
        scroll: { key: "ArrowDown", edge: "scrollTop" }
      }
    }
  },
  {
    id: "form",
    prefix: "composite-form--",
    kind: "form",
    stories: {
      default: {
        controls: [
          field("Username", {
            invalid: "false",
            description: "This is your public display name."
          }),
          button("Submit")
        ],
        error: "Username must be at least 2 characters."
      },
      "with-validation-error": {
        controls: [
          field("Username", {
            invalid: "true",
            description: "Username must be at least 2 characters."
          })
        ]
      }
    }
  },
  {
    id: "data-table",
    prefix: "composite-datatable--",
    kind: "rows",
    notApplicable: { ...noOverlay("Data table"), ...noState("Data table") },
    stories: {
      playground: { controls: [], content: invoices, text: [...COLUMNS, ...INVOICES] },
      "row-clickable": {
        controls: [],
        content: [...invoices.slice(0, 1), ...invoices.slice(1)],
        text: INVOICES,
        stops: INVOICES
      },
      empty: text("No invoices yet", "Invoices will show up here once they're created.")
    }
  },
  {
    id: "ai-button",
    prefix: "ai-components-one-ai-button-every-capability--",
    kind: "menus",
    stories: {
      playground: { controls: [button("AI Draft")], menus: [] },
      "split-dropdown-menus": {
        controls: splits("AI Draft", "AI Draft", "AI Draft..."),
        menus: [
          aiMenu(
            1,
            CAPABILITIES.slice(0, 10).map((name) => item(name))
          ),
          aiMenu(3),
          aiMenu(5)
        ]
      },
      library: {
        controls: [
          ...["AI Draft", "AI Summarize", "AI Rewrite", "AI Translate"].map((name) => button(name)),
          ...iconSizes,
          ...iconSizes,
          ...iconSizes,
          ...splits("AI Draft", "AI Draft", "AI Draft..."),
          button("Generating..."),
          button("AI Clean Up Records"),
          ...CAPABILITIES.map((name) => button(name))
        ],
        // The same three split buttons as in the story above.
        menus: []
      }
    }
  },
  {
    id: "ai-panel",
    prefix: "ai-components-aipanel--",
    kind: "mixed",
    notApplicable: noOverlay("AI panel"),
    stories: {
      playground: chat("+ Thread", "Review draft", "Show sources"),
      interactive: chat("Review draft", "Show sources"),
      empty: chat(),
      "with-response-actions": chat(
        "Good response",
        "Bad response",
        "Copy response",
        ...FOLLOW_UPS
      ),
      "formatted-content": chat(
        "Draft a reply to Northwind Corp about the invoice export",
        "Show every ticket that has waited longer than one day",
        "Which customers have opened more than one ticket this week?",
        "Show urgent tickets"
      )
    }
  },
  {
    id: "ai-response-card",
    prefix: "ai-components-airesponsecard--",
    kind: "mixed",
    stories: {
      playground: fullResponse,
      "single-section": response([]),
      "no-table-or-code": response([]),
      interactive: fullResponse
    }
  },
  {
    id: "code-block",
    prefix: "primitives-codeblock--",
    kind: "mixed",
    notApplicable: noState("Code block"),
    stories: {
      ...Object.fromEntries(
        [
          ["playground", "sql"],
          ["type-script", "Greeting.tsx"],
          ["json-example", "config.json"],
          ["bash", "bash"],
          ["with-line-numbers", "Greeting.tsx"],
          ["with-highlighted-lines", "Greeting.tsx"]
        ].map(([story, name]) => [story, code(name, { keepsFocus: [CODE] })])
      ),
      scrollable: code("renewals.sql", {
        stops: [CODE, "renewals.sql code"],
        scrolls: [["renewals.sql code", "ArrowDown", "scrollTop"]]
      })
    }
  },
  {
    id: "content-state",
    prefix: "composite-contentstate--",
    kind: "button",
    notApplicable: { ...noOverlay("Content state"), ...noState("Content state") },
    stories: {
      default: EMPTY,
      playground: EMPTY,
      empty: EMPTY,
      loading: loading("Loading projects"),
      error: FAILED,
      "variant-collection": {
        controls: [button("New project"), button("Try again")],
        content: [
          { role: "region", name: "No projects yet" },
          { role: "status", name: "Loading projects" },
          { role: "alert" }
        ]
      },
      responsive: loading("Loading projects", "Loading projects"),
      "custom-skeleton": loading("Loading conversation"),
      "do-and-dont": {
        controls: [button("Try again")],
        content: [{ role: "alert" }, { role: "alert" }]
      }
    }
  },
  {
    id: "file-drop-overlay",
    prefix: "composite-filedropoverlay--",
    kind: "button",
    notApplicable: { ...notInteractive("File drop overlay"), ...noState("File drop overlay") },
    stories: {
      playground: text("Drop your files like there's no limit!"),
      "with-window-drag": text("Drag a file over this window")
    }
  },
  {
    id: "file-upload-dropzone",
    prefix: "composite-fileuploaddropzone--",
    kind: "field",
    notApplicable: noOverlay("File upload dropzone"),
    stories: {
      playground: upload(),
      "custom-copy": upload("Add your contracts"),
      "with-upload-flow": upload(),
      "card-only-drop": upload(),
      disabled: upload(undefined, disabled)
    }
  },
  {
    id: "file-upload-progress-list",
    prefix: "composite-fileuploadprogresslist--",
    kind: "mixed",
    notApplicable: {
      "kbd-focus-return": "The product removes the file, so it also decides where focus goes."
    },
    stories: {
      uploading: files(
        "Uploading files",
        ...remove,
        button("Cancel"),
        button("Create Project", disabled)
      ),
      uploaded: files(
        "Files uploaded successfully",
        ...remove,
        button("Cancel"),
        button("Create Project")
      ),
      "creating-project-disabled": files(
        "Creating your project",
        ...remove.map(({ name }) => button(name, disabled)),
        button("Cancel"),
        button("Creating Project…", disabled)
      ),
      "mixed-errors-partial-success": files(
        "Uploading files",
        remove[0],
        remove[2],
        ...["scanned-form.jpg", "budget.xlsx"].flatMap((name) => [
          button(`Retry ${name}`),
          button(`Remove ${name}`)
        ]),
        button("Cancel"),
        button("Create Project")
      ),
      "project-creation-failed": files(
        "Files uploaded successfully",
        ...remove,
        button("Cancel"),
        button("Try again")
      ),
      "live-progress": {
        ...files(
          "Files uploaded successfully",
          ...remove,
          button("Cancel"),
          button("Create Project")
        ),
        // The files finish by themselves; the check starts after that.
        after: "Files uploaded successfully"
      }
    }
  },
  {
    id: "file-upload-flow",
    prefix: "composite-fileuploadflow--",
    kind: "upload",
    stories: {
      playground: upload(),
      "project-creation-fails": {
        ...upload(),
        failure: "We couldn't create your project. Please try again."
      }
    }
  },
  {
    id: "side-nav",
    prefix: "layout-sidenav--",
    kind: "mixed",
    stories: {
      expanded: nav("Inbox 5", "Collapse"),
      collapsed: nav("Inbox", "Expand navigation"),
      "with-workspace": nav("Inbox 5", "Collapse"),
      "with-custom-logo": nav("Inbox 5", "Collapse"),
      interactive: { ...nav("Inbox 5", "Collapse"), swaps: [["Collapse", "Expand navigation"]] }
    }
  },
  {
    id: "app-shell",
    prefix: "layout-appshell--",
    kind: "mixed",
    notApplicable: {
      "kbd-focus-return": "SideNav and Drawer return focus, and are tested on their own."
    },
    stories: {
      "desktop-light": desktop.light,
      "desktop-dark": desktop.dark,
      "tablet-light": tablet.light,
      "tablet-dark": tablet.dark,
      "mobile-light": mobile.light,
      "mobile-dark": mobile.dark
    }
  },
  {
    id: "chart",
    prefix: "composite-chart--",
    kind: "button",
    notApplicable: { ...notInteractive("Chart"), ...noState("Chart") },
    stories: {
      default: {
        ...text("Desktop", "Mobile"),
        content: [{ role: "figure", name: "Monthly desktop and mobile sessions" }]
      },
      "categorical-palette": {
        ...text("Direct", "Email"),
        content: [{ role: "figure", name: "Revenue by channel" }]
      },
      "table-view": {
        ...text("Jan", "186", "80", "Jun", "214", "140"),
        content: [
          { role: "table", name: "Monthly desktop vs. mobile sessions" },
          ...["Month", "Desktop", "Mobile"].map((name) => ({ role: "columnheader", name }))
        ]
      }
    }
  }
];
