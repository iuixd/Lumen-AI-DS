# Manual accessibility testing

> How to test a Lumen component with a keyboard and screen readers, and how to record the results as conformance evidence.

The automated scan (`pnpm test:a11y`, see `docs/accessibility.md` §21) catches
only part of WCAG. The keyboard check (`pnpm test:a11y:behavior`) covers more,
and gives a component an "automated pass", but neither replaces this test. A
component's conformance becomes `verified` only after
people have also tested it by hand and recorded the results here. The
published status for every component is in
[`docs/accessibility-conformance.md`](accessibility-conformance.md).

## Who tests, and when

- Anyone who can run the assistive technology competently. Name the person or
  team in the record.
- Before a component is proposed for `verified` accessibility or the Stable
  lifecycle.
- Again after any change to a component's markup, roles, keyboard handling, or
  focus behavior. Only the latest run of each combination counts.

Record only tests you actually ran. Never copy results from another
component, version, or combination, and never fill in a record ahead of the
test. A wrong record is worse than a missing one: it publishes a false claim.

## Required combinations

All three must pass for `verified`:

| Combination                 | Setup                                                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Keyboard only               | Any of Chrome, Edge, Firefox, or Safari. No mouse. On macOS Safari, turn on "Press Tab to highlight each item on a webpage". |
| NVDA with Chrome or Firefox | Windows, current NVDA, default settings. Use browse mode and focus mode as a user would.                                     |
| VoiceOver with Safari       | macOS, current Safari, VoiceOver with default settings. Use the VO keys and the rotor.                                       |

Other screen readers (JAWS, Narrator, TalkBack) can be recorded too. They
appear in the record but do not count toward `verified`.

## What to test

Open the component's Storybook page and test every story, including its
disabled, error, loading, and open states. The checks, with their ids, are in
the "Manual test protocol" section of
[`docs/accessibility-conformance.md`](accessibility-conformance.md):

- Keyboard runs record the five `kbd-*` checks. Test focus visibility in light
  and dark themes.
- Screen reader runs record the five `sr-*` checks.

For each check, record:

- `pass`: it works in every story;
- `fail`: it does not work somewhere. Say where in `notes`, and link an issue
  in `issue`;
- `not-applicable`: it cannot apply to this component (for example,
  `kbd-focus-return` for a component with no overlay). Say why in `notes`.

## Record the results

Add or update `registry/accessibility/<component id>.json`. The component id is
the `id` in `registry/components/catalog.json`. Append a new run; do not
overwrite earlier runs.

```json
{
  "$schema": "../schema/accessibility-evidence.v1.schema.json",
  "component": "button",
  "runs": [
    {
      "date": "2027-01-15",
      "tester": "Accessibility guild",
      "protocolVersion": "1.0",
      "uiVersion": "1.1.0",
      "storybookUrl": "https://iuixd.github.io/Lumen-AI-DS/?path=/docs/primitives-button--docs",
      "environment": {
        "assistiveTechnology": "nvda",
        "assistiveTechnologyVersion": "2026.1",
        "browser": "firefox",
        "browserVersion": "146",
        "os": "Windows 11 24H2"
      },
      "checks": [
        { "id": "sr-role", "result": "pass" },
        { "id": "sr-name", "result": "pass" },
        { "id": "sr-state", "result": "pass" },
        {
          "id": "sr-announcements",
          "result": "not-applicable",
          "notes": "Button has no dynamic content of its own."
        },
        { "id": "sr-reading-order", "result": "pass" }
      ]
    }
  ]
}
```

Then regenerate and check:

```bash
corepack pnpm registry:build
corepack pnpm conformance
```

`registry:build` updates the component's `conformance` evidence in
`packages/ui/component-registry.json` and the published report. The
`accessibility` conformance check rejects a record that breaks the schema,
uses an unknown or wrong-category check, a date in the future, or a component
that does not exist.

## After a component is verified

When the report shows `verified`, a maintainer may set the component's
`accessibility.status` to `verified` in `registry/components/catalog.json` and
complete its accessibility contract (semantics, keyboard, focus, naming,
announcements). The `registry` check refuses `verified` accessibility without
verified conformance evidence, and refuses the Stable lifecycle without
`verified` accessibility.

## Weekly NVDA check

`.github/workflows/nvda.yml` runs every Monday on the published Storybook
(P1.09). A temporary Windows machine on GitHub starts NVDA and Chrome, presses
keys, and compares the key words that NVDA says for Button, a disabled Button,
Checkbox, Dialog, and Toast. It also plants three faults (no name, a state that
does not change, no announcement) and fails if NVDA's words do not reveal them.

- It never runs on pull requests, so it cannot block a merge. To run it at
  another time, open **Actions → Weekly NVDA check → Run workflow** on GitHub.
- It repeats everything three times and fails when a check is right in fewer
  than two rounds. The run page shows what NVDA said.
- It does not change the registry, the automated pass, or `verified`. It reads
  NVDA's text, not its sound, and does not cover reading order or VoiceOver.
- GitHub turns off a weekly run after 60 days without activity in the
  repository. Turn it on again on the same page.

The expected words are in `scripts/nvda/scenarios.mjs`. That folder has its own
packages, because Guidepup, which controls NVDA, needs a newer Node than Lumen.
Do not run it on your own computer: it takes over the keyboard.

## Changing the protocol

The protocol lives in `scripts/registry/accessibility.mjs`. Changing what a
check means, or adding or removing one, needs a new `protocol.version`. Runs of
an earlier version stop counting toward `verified`, and components must be
retested.
