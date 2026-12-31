# Lumen Accessibility: Figma Requirements

> What a Figma component must document about accessibility, and the checklist before publishing it. Read it for work in Figma and for design reviews. For code, `docs/accessibility.md` is enough.

The sections below were moved word for word from `docs/accessibility.md` §4, §24,
and §26 on 2026-12-31.

# 1. Figma accessibility requirements

Every stable Figma component must document accessibility behavior.

## Required annotations

Each component should include:

```text
Semantic role
Accessible name source
Keyboard interaction
Focus entry and exit
Focus order
ARIA state or property
Status announcement
Error relationship
Target size
Reduced-motion behavior
Known limitations
```

## Layer order

Figma layer order should reflect intended reading order whenever practical.

Avoid using visual placement that implies a different reading order from the semantic structure.

## Component descriptions

Published components should describe:

- when to use
- when not to use
- required labels
- prohibited content
- keyboard model
- focus behavior
- screen-reader expectations
- accessibility dependencies

## Variants and states

Figma component sets should include applicable states:

```text
Default
Hover
Pressed
Focus
Disabled
Loading
Selected
Checked
Indeterminate
Expanded
Read Only
Invalid
Success
Warning
Error
```

Unsupported combinations should not be published.

## Figma limitations

Figma can document but cannot fully validate:

- semantic HTML
- actual tab order
- screen-reader announcements
- keyboard behavior
- DOM relationships
- browser zoom and reflow
- runtime focus management

These must be validated in Storybook and code.

---

# 2. Figma accessibility review checklist

Before publishing a component:

- [ ] Component has visible focus state.
- [ ] Text and icons use semantic tokens.
- [ ] Contrast has been checked in all modes.
- [ ] States do not rely on color alone.
- [ ] Target sizes are documented.
- [ ] Reading order is logical.
- [ ] Keyboard behavior is annotated.
- [ ] Accessible name source is documented.
- [ ] Error and status behavior is documented.
- [ ] Reduced-motion behavior is documented.
- [ ] Long text and localization are demonstrated.
- [ ] Component-specific accessibility limitations are listed.

---

# 3. Current Figma verification status

Verified from the supplied Figma node:

- Colors section exists
- Typography section exists
- Scale section exists
- Spacing section exists
- Radius section exists
- visible typography sizes and line heights
- documented spacing scale
- documented radius scale

Not verified from this foundation node:

- exact color contrast pairs
- semantic color aliases
- focus-ring values
- target sizes for components
- component keyboard behavior
- accessible names
- ARIA mappings
- component-specific states
- reduced-motion values
- complete Light and Dark mode mappings

These items require direct inspection of Figma Variables and component-specific Dev Mode nodes, followed by validation in code and Storybook.
