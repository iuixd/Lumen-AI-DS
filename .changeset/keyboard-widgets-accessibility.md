---
"@lumen/ui": minor
---

Fix keyboard and screen reader problems that the new automated checks found.

- **Highlighted items** in DropdownMenu, ContextMenu, Menubar, Select, Command, and the AIButton menu show a focus ring; the background color alone was too weak. DropdownMenu, Menubar, Select, and Command also show it when a mouse highlights an item. Menubar and NavigationMenu triggers show one too, and Slider's ring is thicker.
- **Command** names its search field, shows when the field has focus, and tells a screen reader the first option. `CommandDialog` has a new `label` prop.
- **ContextMenu** can be reached with Tab and opened with Shift+F10 or the Menu key.
- **Focus no longer gets lost** when Carousel reaches an end, SideNav collapses, AIButton's menu closes after a choice, AIResponseCard regenerates, or FileUploadFlow changes step. `Modal` has a new `onCloseAutoFocus` prop for a dialog that removes its own opener. AIResponseCard's Regenerate button now uses `aria-disabled` instead of `disabled` while it loads.
- **SegmentedControl** also moves with the up and down arrow keys, and can be reached when nothing is selected.
- **DataTable** has an `aria-label` prop, and a clickable row is named by its first cell. A named Chart is a figure. AppShell's divider has a name. A disabled Slider says that it is disabled.
