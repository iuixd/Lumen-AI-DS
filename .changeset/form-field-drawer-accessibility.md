---
"@lumen/ui": patch
---

Fix two accessibility problems. `FormField` now links its hint or error to the field, and exposes the field as invalid and required, so an `Input` with an error also gets its error border. This works when the field is the direct child and its `id` equals `htmlFor`; its own `aria-*` props win. `Drawer` now moves focus inside when it opens, instead of leaving it on the page behind. Pass `autoFocus={false}` to keep the old behavior.

The component registry adds written accessibility requirements for 33 components and automated accessibility results for the same 33. `automatedAccessibility.status` can now be `not-applicable`, with the reason in `notes` (schema 1.4.0).
