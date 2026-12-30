import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "../../lib/cn"
import { Button } from "./button"
import { Input } from "./input"
import { Textarea } from "./textarea"

/**
 * Adapted from shadcn/ui's Input Group (new-york style) — internal to
 * @lumen/ui. Changes from the generated source:
 * - imports resolve via this repo's existing relative-import convention
 * - dropped every `dark:` class (this repo has zero Tailwind `dark:`
 *   usage — dark mode is `[data-theme="dark"]`-driven, every bridged
 *   color already swaps per-theme on its own, per rule 7)
 * - root's bare `shadow-xs` dropped (no shadow precedent on `Input`/
 *   `Textarea`, same as every other Input-family adaptation) and
 *   `dark:bg-input/30` replaced with a plain `bg-transparent`, matching
 *   `Input`/`Textarea`'s own resting background in both themes
 * - the aria-invalid error ring (`ring-destructive/20` /
 *   `dark:ring-destructive/40`) replaced with a solid `ring-destructive`
 *   — opacity modifiers are unreliable against this repo's bridged raw-hex
 *   colors (see docs/shadcn-integration.md §5); `--destructive` already
 *   resolves through a theme-aware Lumen token, so the dark-mode variant
 *   is unnecessary
 * - addon/text content uses Lumen's `input-md` type scale instead of bare
 *   `text-sm`, matching `Input`'s own established convention
 * - `InputGroupButton`'s base classes dropped their own bare `text-sm`:
 *   `cn()`'s tailwind-merge extension treats typography-scale classes and
 *   `text-*` font-size classes as the same conflict group (see
 *   `packages/ui/src/lib/cn.ts`), so a later `text-sm` here would have
 *   silently overridden `Button`'s own `text-label-md`/`text-label-sm`
 * - `InputGroupAddon`'s click-to-focus-sibling-input convenience (a
 *   `role="group"` div with an `onClick`) was dropped entirely rather than
 *   kept: every combination tried (role+click, plain div+click,
 *   role+click+keydown) still failed one of this repo's
 *   `jsx-a11y/no-noninteractive-element-interactions` /
 *   `no-static-element-interactions` / `click-events-have-key-events`
 *   rules, because satisfying all three fully requires a real `tabIndex`
 *   — which would add a confusing, purposeless extra Tab stop before every
 *   input in the app, including purely decorative icon-only addons. That
 *   regression is worse than losing a "click the empty padding" nicety;
 *   `InputGroupInput`/`InputGroupButton`/etc. remain independently and
 *   correctly focusable/clickable on their own, so no functionality is
 *   actually lost — consistent with this repo's established "accept a
 *   minor API/behavior gap rather than paper over it" precedent (see
 *   docs/shadcn-integration.md §7.8)
 * - the group draws the hover, focus, and error states in `Input`'s colors and
 *   widths (border plus ring: 2.5px on focus, 2px on error), and the control
 *   inside draws none, which would be a square in the rounded group. With an
 *   error, focus adds an outline, because the border keeps the error color.
 *   No Figma source yet (2026-12-28).
 */

function InputGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group"
      role="group"
      className={cn(
        "group/input-group border-input relative flex w-full items-center rounded-md border bg-transparent transition-[color,box-shadow]",
        "h-9 has-[>textarea]:h-auto",

        // Variants based on alignment.
        "has-[>[data-align=inline-start]]:[&>input]:pl-2",
        "has-[>[data-align=inline-end]]:[&>input]:pr-2",
        "has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-start]]:[&>input]:pb-3",
        "has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-end]]:[&>input]:pt-3",

        "hover:border-[var(--color-input-primary-hover-border)]",

        // Transparent, for high contrast mode. Also the style and offset of the
        // outline that focus adds with an error, below.
        "has-[[data-slot=input-group-control]:focus-visible]:outline-none",

        // Focus state.
        "has-[[data-slot=input-group-control]:not([aria-invalid=true]):focus-visible]:border-[var(--color-input-primary-focused-border)] has-[[data-slot=input-group-control]:not([aria-invalid=true]):focus-visible]:ring-[length:var(--input-field-border-width-md)] has-[[data-slot=input-group-control]:not([aria-invalid=true]):focus-visible]:ring-[color:var(--color-input-primary-focused-border)]",

        // Error state.
        "has-[[data-slot][aria-invalid=true]]:border-[var(--color-input-primary-error-border)] has-[[data-slot][aria-invalid=true]]:ring-1 has-[[data-slot][aria-invalid=true]]:ring-[color:var(--color-input-primary-error-border)]",

        // Focus with an error. The outline goes around the error ring.
        "has-[[data-slot=input-group-control][aria-invalid=true]:focus-visible]:outline-[length:var(--input-focus-width-md)] has-[[data-slot=input-group-control][aria-invalid=true]:focus-visible]:outline-[color:var(--color-input-primary-focused-border)]",

        className
      )}
      {...props}
    />
  )
}

const inputGroupAddonVariants = cva(
  "text-muted-foreground flex h-auto cursor-text select-none items-center justify-center gap-2 py-1.5 text-input-md font-medium group-data-[disabled=true]/input-group:opacity-50 [&>kbd]:rounded-[calc(var(--radius)-5px)] [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      align: {
        "inline-start":
          "order-first pl-3 has-[>button]:ml-[-0.45rem] has-[>kbd]:ml-[-0.35rem]",
        "inline-end":
          "order-last pr-3 has-[>button]:mr-[-0.4rem] has-[>kbd]:mr-[-0.35rem]",
        "block-start":
          "[.border-b]:pb-3 order-first w-full justify-start px-3 pt-3 group-has-[>input]/input-group:pt-2.5",
        "block-end":
          "[.border-t]:pt-3 order-last w-full justify-start px-3 pb-3 group-has-[>input]/input-group:pb-2.5",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
)

function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      {...props}
    />
  )
}

const inputGroupButtonVariants = cva("flex items-center gap-2 shadow-none", {
  variants: {
    size: {
      xs: "h-6 gap-1 rounded-[calc(var(--radius)-5px)] px-2 has-[>svg]:px-2 [&>svg:not([class*='size-'])]:size-3.5",
      sm: "h-8 gap-1.5 rounded-md px-2.5 has-[>svg]:px-2.5",
      "icon-xs":
        "size-6 rounded-[calc(var(--radius)-5px)] p-0 has-[>svg]:p-0",
      "icon-sm": "size-8 p-0 has-[>svg]:p-0",
    },
  },
  defaultVariants: {
    size: "xs",
  },
})

function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size"> &
  VariantProps<typeof inputGroupButtonVariants>) {
  return (
    <Button
      type={type}
      data-size={size}
      variant={variant}
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  )
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "text-muted-foreground flex items-center gap-2 text-input-md [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none",
        className
      )}
      {...props}
    />
  )
}

function InputGroupInput({
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "size">) {
  return (
    <Input
      data-slot="input-group-control"
      size="sm"
      className={cn(
        "h-auto flex-1 rounded-none border-0 bg-transparent shadow-none hover:border-0 focus-visible:border-0 focus-visible:ring-0 aria-invalid:border-0 focus-visible:outline-0 aria-invalid:focus-visible:outline-0",
        className
      )}
      {...props}
    />
  )
}

function InputGroupTextarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn(
        "flex-1 resize-none rounded-none border-0 bg-transparent py-3 shadow-none focus-visible:ring-0 aria-invalid:ring-0 focus-visible:outline-0 aria-invalid:focus-visible:outline-0",
        className
      )}
      {...props}
    />
  )
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
}
