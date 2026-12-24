---
"@lumen/tokens": patch
"@lumen/ui": minor
"@lumen/patterns": patch
---

Close the remaining accessibility gaps found by the automated scan.

- `TextLink` is underlined by default. Pass `underline="hover"` for links outside running text, such as breadcrumbs.
- `Slider` passes `aria-label` and `aria-labelledby` to its thumb. Range sliders accept `thumbLabels`, one name per thumb.
- `ScrollArea`, `ResizablePanel`, and `CodeBlock` can be reached and scrolled with the keyboard when their content overflows. `aria-label` on `ScrollArea` and `ResizablePanel` names the scrolling element.
- `CommandEmpty` renders in a status region after the list, so screen readers announce it. `CommandSeparator` is hidden from screen readers.
- `Item` inside `ItemGroup` is a list item.
- `--color-input-primary-placeholder-text` is `#626B6E` in the light theme, and `--color-content-state-icon-fg` is `#F9F3F7` in the dark theme.
