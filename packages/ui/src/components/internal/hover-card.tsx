import * as React from "react"
import * as HoverCardPrimitive from "@radix-ui/react-hover-card"

import { cn } from "../../lib/cn"

/**
 * Adapted from shadcn/ui's HoverCard (new-york style) — internal to
 * @lumen/ui. Same adaptations as Popover.tsx (relative imports, bridged
 * `--shadow-menu-default` instead of `shadow-md`, dropped animation
 * classes — see its header comment for the full rationale).
 *
 * One behavior differs from Radix. There, Escape closes the card but leaves
 * the timer that focus or hover started, so the card opens again by itself.
 * Here, the card stays closed after Escape until the next focus or hover.
 */
const EscapedContext = React.createContext<React.MutableRefObject<boolean> | null>(null)

const HoverCard = ({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Root>) => {
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen)
  const escaped = React.useRef(false)

  const handleOpenChange = (next: boolean) => {
    if (next && escaped.current) return
    setOwnOpen(next)
    onOpenChange?.(next)
  }

  return (
    <EscapedContext.Provider value={escaped}>
      <HoverCardPrimitive.Root
        open={openProp ?? ownOpen}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </EscapedContext.Provider>
  )
}
HoverCard.displayName = HoverCardPrimitive.Root.displayName

const HoverCardTrigger = React.forwardRef<
  React.ElementRef<typeof HoverCardPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Trigger>
>(({ onFocus, onPointerEnter, ...props }, ref) => {
  const escaped = React.useContext(EscapedContext)
  const allowOpen = () => {
    if (escaped) escaped.current = false
  }
  return (
    <HoverCardPrimitive.Trigger
      ref={ref}
      onFocus={(event) => {
        allowOpen()
        onFocus?.(event)
      }}
      onPointerEnter={(event) => {
        allowOpen()
        onPointerEnter?.(event)
      }}
      {...props}
    />
  )
})
HoverCardTrigger.displayName = HoverCardPrimitive.Trigger.displayName

const HoverCardContent = React.forwardRef<
  React.ElementRef<typeof HoverCardPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Content>
>(({ className, align = "center", sideOffset = 4, onEscapeKeyDown, ...props }, ref) => {
  const escaped = React.useContext(EscapedContext)
  return (
    <HoverCardPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      onEscapeKeyDown={(event) => {
        onEscapeKeyDown?.(event)
        if (escaped && !event.defaultPrevented) escaped.current = true
      }}
      className={cn(
        "z-50 w-64 rounded-md border bg-popover p-4 text-popover-foreground shadow-[shadow:var(--shadow-menu-default)] outline-none",
        className
      )}
      {...props}
    />
  )
})
HoverCardContent.displayName = HoverCardPrimitive.Content.displayName

export { HoverCard, HoverCardTrigger, HoverCardContent }
