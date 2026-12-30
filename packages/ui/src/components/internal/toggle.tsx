import * as React from "react"
import * as TogglePrimitive from "@radix-ui/react-toggle"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "../../lib/cn"

/**
 * Adapted from shadcn/ui's Toggle (new-york style) — internal to
 * @lumen/ui. Changes from the generated source:
 * - imports resolve via this repo's existing relative-import convention
 * - `text-sm` replaced with Lumen's `label-md` type scale
 * - `shadow-sm` dropped on the outline variant — no Lumen precedent for
 *   shadow on a button-like control (Button.tsx itself has none)
 * Re-fixed 2026-07-23 after the shadcn CLI silently reverted this file
 * (unprompted, as a registryDependency of `toggle-group`) during batch 4.
 */
const toggleVariants = cva(
  // High contrast mode removes the fill of a pressed toggle, so a border marks it.
  "inline-flex items-center justify-center gap-2 rounded-md text-label-md font-medium transition-colors hover:bg-muted hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-accent data-[state=on]:text-accent-foreground forced-colors:border-2 forced-colors:focus-visible:relative forced-colors:focus-visible:z-10 forced-colors:data-[state=on]:border-[color:Highlight] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent forced-colors:border-[color:Canvas]",
        outline: "border border-input bg-transparent hover:bg-accent hover:text-accent-foreground"
      },
      size: {
        default: "h-9 px-2 min-w-9",
        sm: "h-8 px-1.5 min-w-8",
        lg: "h-10 px-2.5 min-w-10"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
)

const Toggle = React.forwardRef<
  React.ElementRef<typeof TogglePrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>
>(({ className, variant, size, ...props }, ref) => (
  <TogglePrimitive.Root ref={ref} className={cn(toggleVariants({ variant, size, className }))} {...props} />
))

Toggle.displayName = TogglePrimitive.Root.displayName

export { Toggle, toggleVariants }
