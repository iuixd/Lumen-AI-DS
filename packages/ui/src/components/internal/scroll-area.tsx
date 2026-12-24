"use client"

import * as React from "react"
import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area"

import { cn } from "../../lib/cn"
import { scrollFocusClassName, useScrollFocus } from "../../lib/useScrollFocus"

/**
 * Adapted from shadcn/ui's ScrollArea — internal to @lumen/ui. Only the
 * import path changed; `bg-border`/`border-l-transparent`/`border-t-transparent`
 * already resolve through the bridge, and there's no icon, animation, or
 * dark-mode-specific styling to adapt here.
 *
 * Accessibility addition: the viewport becomes a Tab stop when its content
 * overflows and holds nothing focusable, so keyboard users can scroll it in
 * every browser. `aria-label`/`aria-labelledby` name the viewport, the
 * element that takes focus, unless the caller gives the root its own `role`.
 */
const ScrollArea = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root>
>(({ className, children, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, ...props }, ref) => {
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const needsFocus = useScrollFocus(viewportRef)
  const name = { "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby }
  const namesViewport = !props.role && Boolean(ariaLabel || ariaLabelledby)
  return (
    <ScrollAreaPrimitive.Root
      ref={ref}
      className={cn("relative overflow-hidden", className)}
      {...(namesViewport ? undefined : name)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        ref={viewportRef}
        tabIndex={needsFocus ? 0 : undefined}
        className={cn("h-full w-full rounded-[inherit]", scrollFocusClassName)}
        {...(namesViewport ? { role: "group", ...name } : undefined)}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
})
ScrollArea.displayName = ScrollAreaPrimitive.Root.displayName

const ScrollBar = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>
>(({ className, orientation = "vertical", ...props }, ref) => (
  <ScrollAreaPrimitive.ScrollAreaScrollbar
    ref={ref}
    orientation={orientation}
    className={cn(
      "flex touch-none select-none transition-colors",
      orientation === "vertical" && "h-full w-2.5 border-l border-l-transparent p-[1px]",
      orientation === "horizontal" && "h-2.5 flex-col border-t border-t-transparent p-[1px]",
      className
    )}
    {...props}
  >
    <ScrollAreaPrimitive.ScrollAreaThumb className="relative flex-1 rounded-full bg-border" />
  </ScrollAreaPrimitive.ScrollAreaScrollbar>
))
ScrollBar.displayName = ScrollAreaPrimitive.ScrollAreaScrollbar.displayName

export { ScrollArea, ScrollBar }
