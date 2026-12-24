# Accessibility test sheet: first 10 components

> Test 10 Lumen components with a keyboard, NVDA, and VoiceOver, and write down the results.

This sheet covers `@lumen/ui` 1.2.0 and later 1.2 patch releases, and test
protocol 1.0. Write the exact version you tested, shown on the
[releases page](https://github.com/iuixd/Lumen-AI-DS/releases), in your session
details. The full rules are in
[`docs/accessibility-testing.md`](accessibility-testing.md). All 10 components
pass the automated scan, so these manual results are what they still need to
become `verified`.

**Record only what you tested yourself.** Leave a cell empty if you did not
run the check. An empty cell is useful, but a guess publishes a false claim.

## Choose a round

You can do one round or several, and different people can do different rounds.
Finish Button first as a trial, then continue with the rest.

| Round     | You need                                                 |
| --------- | -------------------------------------------------------- |
| Keyboard  | Chrome, Edge, Firefox, or Safari. Do not use the mouse.  |
| NVDA      | Windows, current NVDA, and Chrome or Firefox             |
| VoiceOver | A Mac with current Safari and VoiceOver default settings |

For keyboard testing in Safari, first turn on "Press Tab to highlight each
item on a webpage" in Safari's Advanced settings.

## Run the test

1. Fill in the session details for your round.
2. Open each story from the links under "Components". Each link shows the
   story alone, without the Storybook menus.
3. Run the five checks for your round on **every** story of the component.
4. In the keyboard round, repeat `kbd-focus-visible` in the dark theme: add
   `&globals=theme:dark` to the end of the story's address.
5. Enter one result per check in your round's results table:
   - `pass`: it works in every story.
   - `fail`: it does not work in at least one story.
   - `n/a`: it cannot apply to this component.
6. For every `fail` and `n/a`, add a row to the notes table.

## Components

"Expected keys" lists what each control should respond to. "Look closely at"
lists places where a problem is more likely. They are not known results.

### Button

- **Component id:** `button`
- **Stories (5):**
  - [Default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-button--default)
  - [Disabled](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-button--disabled)
  - [Icon positions](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-button--icon-positions)
  - [Sizes](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-button--sizes)
  - [Variants](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-button--variants)
- **Expected keys:** Enter and Space activate the button.
- **Look closely at:** The icon-only button in Icon positions: is it announced as "Add item"?

### Checkbox

- **Component id:** `checkbox`
- **Stories (6):**
  - [Checked by default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-checkbox--checked-by-default)
  - [Default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-checkbox--default)
  - [Disabled](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-checkbox--disabled)
  - [Error state](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-checkbox--error-state)
  - [Indeterminate](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-checkbox--indeterminate)
  - [Sizes](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-checkbox--sizes)
- **Expected keys:** Space checks and unchecks.
- **Look closely at:** Indeterminate: is it announced as partially checked? This story does not change when activated, by design. Error state: is it announced as invalid?

### RadioGroup

- **Component id:** `radio-group`
- **Stories (1):**
  - [Default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-radiogroup--default)
- **Expected keys:** Tab moves to the selected option. Arrow keys move between options and select them.
- **Look closely at:** The disabled Compact option: do the arrow keys skip it?

### Switch

- **Component id:** `switch`
- **Stories (3):**
  - [Checked by default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-switch--checked-by-default)
  - [Default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-switch--default)
  - [Disabled](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-switch--disabled)
- **Expected keys:** Space and Enter turn it on and off.
- **Look closely at:** Is the on or off state announced each time it changes?

### Input

- **Component id:** `input`
- **Stories (6):**
  - [Default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-input--default)
  - [Disabled](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-input--disabled)
  - [Error state](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-input--error-state)
  - [File type](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-input--file-type)
  - [Search variant](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-input--search-variant)
  - [Sizes](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-input--sizes)
- **Expected keys:** Typing and the standard text editing keys work. In File type, Enter or Space opens the file picker.
- **Look closely at:** The stories have placeholder text but no visible label: is each field announced with a meaningful name, including File type? Is Error state announced as invalid?

### Textarea

- **Component id:** `textarea`
- **Stories (4):**
  - [Default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-textarea--default)
  - [Disabled](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-textarea--disabled)
  - [Small viewport](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-textarea--small-viewport)
  - [With value](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-textarea--with-value)
- **Expected keys:** Typing and the standard text editing keys work. Tab leaves the field.
- **Look closely at:** The stories have placeholder text but no visible label: is each field announced with a meaningful name, including With value?

### Accordion

- **Component id:** `accordion`
- **Stories (5):**
  - [Default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-accordion--default)
  - [Disabled item](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-accordion--disabled-item)
  - [Long content](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-accordion--long-content)
  - [Multiple open](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-accordion--multiple-open)
  - [Small viewport](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-accordion--small-viewport)
- **Expected keys:** Enter and Space open and close a section. Up and Down arrows, Home, and End move between section headings.
- **Look closely at:** Is expanded or collapsed announced? Is the disabled section skipped?

### Dialog

- **Component id:** `dialog`
- **Stories (2):**
  - [Default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-dialog--default)
  - [Open state](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-dialog--open-state)
- **Expected keys:** Enter or Space on the button opens it. Tab stays inside. Escape closes it.
- **Look closely at:** After closing, does focus return to the button that opened it? Check both stories, because Open state opens the dialog in a different way. Are the title and description announced on opening?

### Tooltip

- **Component id:** `tooltip`
- **Stories (2):**
  - [Default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-tooltip--default)
  - [Open by default](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=primitives-tooltip--open-by-default)
- **Expected keys:** Tab to the button shows the tooltip. Escape hides it.
- **Look closely at:** Is the tooltip text announced when the button receives focus?

### Toast

- **Component id:** `toast`
- **Stories (5):**
  - [All tones](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-toast--all-tones)
  - [Manual dismiss](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-toast--manual-dismiss)
  - [Pause on hover](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-toast--pause-on-hover)
  - [Playground](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-toast--playground)
  - [Solid](https://iuixd.github.io/Lumen-AI-DS/iframe.html?viewMode=story&id=composite-toast--solid)
- **Expected keys:** Enter or Space on a button shows a toast. Tab reaches its close button, and Enter or Space closes it.
- **Look closely at:** Can you reach the close button before the toast disappears after 6 seconds? Does the countdown pause while focus is on the toast? Where does focus go after closing? Is each toast announced without moving focus, including when several appear at once?

## Keyboard round

| Session detail               | Value |
| ---------------------------- | ----- |
| Tester (person or team)      |       |
| Date                         |       |
| `@lumen/ui` version          |       |
| Browser and version          |       |
| Operating system and version |       |

| Check               | What to confirm                                                                      |
| ------------------- | ------------------------------------------------------------------------------------ |
| `kbd-reach`         | Tab and Shift+Tab reach every interactive part, in an order that matches the layout. |
| `kbd-operate`       | Every action works with the expected keys.                                           |
| `kbd-focus-visible` | You can always see where focus is, in light and dark themes.                         |
| `kbd-no-trap`       | Focus never gets stuck, except inside an open modal, which Escape closes.            |
| `kbd-focus-return`  | When something closes or disappears, focus goes to a sensible place.                 |

| Component  | `kbd-reach` | `kbd-operate` | `kbd-focus-visible` | `kbd-no-trap` | `kbd-focus-return` |
| ---------- | ----------- | ------------- | ------------------- | ------------- | ------------------ |
| Button     |             |               |                     |               |                    |
| Checkbox   |             |               |                     |               |                    |
| RadioGroup |             |               |                     |               |                    |
| Switch     |             |               |                     |               |                    |
| Input      |             |               |                     |               |                    |
| Textarea   |             |               |                     |               |                    |
| Accordion  |             |               |                     |               |                    |
| Dialog     |             |               |                     |               |                    |
| Tooltip    |             |               |                     |               |                    |
| Toast      |             |               |                     |               |                    |

## Screen reader checks

Use these for both the NVDA and VoiceOver rounds.

| Check              | What to confirm                                                                           |
| ------------------ | ----------------------------------------------------------------------------------------- |
| `sr-role`          | Each part is announced as the right kind of control, such as "button" or "checkbox".      |
| `sr-name`          | Each control is announced with a meaningful name.                                         |
| `sr-state`         | States and values are announced, and updated when they change.                            |
| `sr-announcements` | Changes such as errors and notifications are announced without moving focus unexpectedly. |
| `sr-reading-order` | Reading order matches the visual order, and decoration is not announced.                  |

## NVDA round

Test in both browse mode and focus mode. Press NVDA+Space to switch.

| Session detail                          | Value |
| --------------------------------------- | ----- |
| Tester (person or team)                 |       |
| Date                                    |       |
| `@lumen/ui` version                     |       |
| NVDA version                            |       |
| Browser (Chrome or Firefox) and version |       |
| Windows version                         |       |

| Component  | `sr-role` | `sr-name` | `sr-state` | `sr-announcements` | `sr-reading-order` |
| ---------- | --------- | --------- | ---------- | ------------------ | ------------------ |
| Button     |           |           |            |                    |                    |
| Checkbox   |           |           |            |                    |                    |
| RadioGroup |           |           |            |                    |                    |
| Switch     |           |           |            |                    |                    |
| Input      |           |           |            |                    |                    |
| Textarea   |           |           |            |                    |                    |
| Accordion  |           |           |            |                    |                    |
| Dialog     |           |           |            |                    |                    |
| Tooltip    |           |           |            |                    |                    |
| Toast      |           |           |            |                    |                    |

## VoiceOver round

Use the VO keys (Control+Option) to move through the page, and the rotor (VO+U).

| Session detail                                     | Value |
| -------------------------------------------------- | ----- |
| Tester (person or team)                            |       |
| Date                                               |       |
| `@lumen/ui` version                                |       |
| Safari version                                     |       |
| macOS version (this is also the VoiceOver version) |       |

| Component  | `sr-role` | `sr-name` | `sr-state` | `sr-announcements` | `sr-reading-order` |
| ---------- | --------- | --------- | ---------- | ------------------ | ------------------ |
| Button     |           |           |            |                    |                    |
| Checkbox   |           |           |            |                    |                    |
| RadioGroup |           |           |            |                    |                    |
| Switch     |           |           |            |                    |                    |
| Input      |           |           |            |                    |                    |
| Textarea   |           |           |            |                    |                    |
| Accordion  |           |           |            |                    |                    |
| Dialog     |           |           |            |                    |                    |
| Tooltip    |           |           |            |                    |                    |
| Toast      |           |           |            |                    |                    |

## Notes

Add a row for every `fail` and every `n/a`. For a `fail`, say what you did, what
happened, and what you expected.

| Round | Component | Check | Story | What happened, or why it does not apply | Issue link |
| ----- | --------- | ----- | ----- | --------------------------------------- | ---------- |
|       |           |       |       |                                         |            |
|       |           |       |       |                                         |            |
|       |           |       |       |                                         |            |
|       |           |       |       |                                         |            |
|       |           |       |       |                                         |            |
|       |           |       |       |                                         |            |
|       |           |       |       |                                         |            |
|       |           |       |       |                                         |            |

## When you finish

Send the sheet to the Lumen maintainer, even if some rounds are empty or some
checks failed. The maintainer copies each round into
`registry/accessibility/<component id>.json`, as described in
[`docs/accessibility-testing.md`](accessibility-testing.md#record-the-results).
A component becomes `verified` only when all three rounds pass.
