/**
 * The line below the title of each generated component page: what it is for, in
 * one or two short sentences. Keyed by the last part of the story title. A test
 * fails when a component has none. Pages written in MDX have their own line.
 */
export const INTRO_LINES: Record<string, string> = {
  // Actions
  Button: "Starts an action. Use one primary button in each area of a page.",
  ButtonGroup: "Joins related buttons into one control.",
  IconButton: "A button with only an icon. Always give it a label for screen readers.",
  SplitButton: "One main action, with a menu of related ones beside it.",
  ThemeToggle: "Switches between the light and the dark theme.",
  Toggle: "A button that stays on or off, such as bold in an editor.",
  ToggleGroup: "A set of toggles where people can turn on one, or several.",
  // Forms
  Calendar: "Picks one date, or a range of dates.",
  Checkbox: "Turns one option on or off, or picks several from a list.",
  ChoiceChip: "Picks an answer from a few short options.",
  FilterChip: "Narrows a list by one property. Remove the chip to clear it.",
  Form: "Connects fields to validation and shows their errors.",
  FormField: "Adds a label, a hint and an error message to one field.",
  Input: "One line of text, such as a name, an email or a search.",
  InputGroup: "Adds text, an icon or a button inside the edge of an input.",
  InputOTP: "Enters a one-time code, one character in each box.",
  Label: "Names a form control. Clicking it moves to the control.",
  Radio: "One option from a set. People can pick only one.",
  RadioGroup: "A set of options where people pick exactly one.",
  SegmentedControl: "Switches between two to five views of the same content.",
  Select: "Picks one option from a longer list.",
  Slider: "Picks a value from a range by dragging.",
  Switch: "Turns a setting on or off right away.",
  Textarea: "Several lines of text, such as a comment.",
  // File upload
  FileDropOverlay: "Covers the page while people drag files over it.",
  FileUploadFlow: "The complete upload: choose files, watch progress, then create a project.",
  // Navigation
  Breadcrumb: "Shows where a page is, with links to the levels above it.",
  Command: "Finds and runs a command from the keyboard.",
  Menubar: "A row of menus at the top of an application.",
  NavigationMenu: "Links to the main sections of a site, with panels for more.",
  Pagination: "Moves through a long list, one page at a time.",
  SideNav: "The main navigation of an application. It collapses to icons.",
  Tabs: "Splits related content into panels, with one shown at a time.",
  TextLink: "A link inside or beside text.",
  // Menus and overlays
  ContextMenu: "A menu that opens with a right-click or a long press.",
  Dialog: "A window that needs an answer before people go on.",
  Drawer: "A panel from the bottom of the screen. Drag it down to close it.",
  DropdownMenu: "A list of actions that opens from a button.",
  HoverCard: "Shows more about a link when people point at it.",
  Modal: "A ready-made dialog with a title, content and actions.",
  Popover: "A small panel beside the control that opens it.",
  Sheet: "A panel from the side of the screen, for longer tasks.",
  Tooltip: "Names a control, or adds a short hint, on hover and focus.",
  // Feedback
  Alert: "A message in the page about something people should know.",
  ContentState: "Shows that content is loading, empty, or failed to load.",
  EmptyState: "Explains why there is nothing here yet, and what to do next.",
  Progress: "Shows how much of a task is done.",
  Skeleton: "Holds the place of content while it loads.",
  Toast: "A short message that appears after an action, then goes away.",
  // Data display
  Accordion: "Stacked sections that open and close, so long content stays short.",
  Avatar: "A picture or the initials of a person or a team.",
  Badge: "A short label for a status or a category.",
  Card: "Groups related content on its own surface.",
  Carousel: "Shows a row of items, a few at a time.",
  Chart: "Shows numbers as bars, lines or areas, in Lumen’s colors.",
  CodeBlock: "Shows code with a button to copy it.",
  Collapsible: "One section that opens and closes.",
  DataTable: "Rows and columns of records, with loading and empty states.",
  Item: "One row of a list, with room for an icon, text and actions.",
  Kbd: "Shows a key or a keyboard shortcut.",
  KPICard: "One key number, with its change over time.",
  Table: "The basic parts of a table. For lists of records, use DataTable.",
  // Layout
  AppShell: "The frame of an application: header, navigation, content and AI panel.",
  AspectRatio: "Keeps an image or a video at a fixed shape.",
  Container: "Centers content and limits its width.",
  Footer: "The bar at the bottom of an application.",
  Grid: "Places items in equal columns.",
  PageHeader: "The title of a page, with its description and actions.",
  Resizable: "Panels that people resize by dragging the line between them.",
  ScrollArea: "A scrolling area with a scrollbar that looks the same everywhere.",
  Separator: "A thin line between groups of content.",
  Stack: "Places items in a row or a column with equal space between them.",
  // Brand
  Icon: "One set of icons for every product. They follow the text color.",
  LumenLogo: "The Lumen mark, as a symbol alone or with the name.",
  // AI components
  "AI Empty Communication State": "What an AI conversation shows before the first message.",
  AIPanel: "A chat with the assistant, beside the page.",
  AIResponseCard: "An AI answer in clear parts: summary, table, code and next steps.",
  "One AI Button, Every Capability":
    "One button for every AI action, such as write, translate and summarize."
};
