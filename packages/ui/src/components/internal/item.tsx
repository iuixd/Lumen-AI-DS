import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "../../lib/cn"
import { Separator } from "./separator"

/**
 * Adapted from shadcn/ui's Item (new-york style) — internal to @lumen/ui.
 * Changes:
 * - imports resolve via this repo's existing relative-import convention
 * - `hover:bg-accent/50`, `ring-ring/50`, and `bg-muted/50` opacity
 *   modifiers replaced with their solid bridged colors: this repo's
 *   bridged colors are raw hex, not the `<alpha-value>`-templated HSL
 *   channels those modifiers are designed around
 * - body/title text uses Lumen's `body-sm` type scale instead of bare
 *   `text-sm`, with the token's own baked-in line-height instead of an
 *   extra `leading-snug`/`leading-normal` override
 * - dropped the explicit `duration-100` transition-duration (no Lumen
 *   motion token backs that specific value) — `transition-colors` alone
 *   already uses Tailwind's default duration, matching how Button.tsx and
 *   every other Lumen primitive already does hover/focus transitions
 */

/** True directly inside an `ItemGroup`, whose `role="list"` requires each row to be a list item. */
const ItemGroupContext = React.createContext(false)

function ItemGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <ItemGroupContext.Provider value={true}>
      <div role="list" data-slot="item-group" className={cn("group/item-group flex flex-col", className)} {...props} />
    </ItemGroupContext.Provider>
  )
}

function ItemSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return <Separator data-slot="item-separator" orientation="horizontal" className={cn("my-0", className)} {...props} />
}

const itemVariants = cva(
  "group/item [a]:hover:bg-accent focus-visible:border-ring focus-visible:ring-ring [a]:transition-colors flex flex-wrap items-center rounded-md border border-transparent text-body-sm transition-colors focus-visible:outline-none focus-visible:ring-[3px]",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline: "border-border",
        muted: "bg-muted"
      },
      size: {
        default: "gap-4 p-4",
        sm: "gap-2.5 px-4 py-3"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
)

function Item({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  role,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemVariants> & { asChild?: boolean }) {
  const inGroup = React.useContext(ItemGroupContext)
  const Comp = asChild ? Slot : "div"
  // A row that is itself a link or button keeps its own role, inside a list item.
  const needsWrapper = inGroup && role !== "listitem" && (asChild || role !== undefined)
  const item = (
    <Comp
      {...(inGroup && !needsWrapper ? { role: "listitem" } : role ? { role } : undefined)}
      data-slot="item"
      data-variant={variant}
      data-size={size}
      className={cn(itemVariants({ variant, size, className }))}
      {...props}
    />
  )
  if (!inGroup) return item
  return (
    <ItemGroupContext.Provider value={false}>
      {needsWrapper ? <div role="listitem">{item}</div> : item}
    </ItemGroupContext.Provider>
  )
}

const itemMediaVariants = cva(
  "flex shrink-0 items-center justify-center gap-2 group-has-[[data-slot=item-description]]/item:translate-y-0.5 group-has-[[data-slot=item-description]]/item:self-start [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: "bg-muted size-8 rounded-sm border [&_svg:not([class*='size-'])]:size-4",
        image: "size-10 overflow-hidden rounded-sm [&_img]:size-full [&_img]:object-cover"
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
)

function ItemMedia({ className, variant = "default", ...props }: React.ComponentProps<"div"> & VariantProps<typeof itemMediaVariants>) {
  return <div data-slot="item-media" data-variant={variant} className={cn(itemMediaVariants({ variant, className }))} {...props} />
}

function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-content"
      className={cn("flex flex-1 flex-col gap-1 [&+[data-slot=item-content]]:flex-none", className)}
      {...props}
    />
  )
}

function ItemTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-title" className={cn("flex w-fit items-center gap-2 text-body-sm font-medium", className)} {...props} />
}

function ItemDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="item-description"
      className={cn(
        "text-muted-foreground line-clamp-2 text-balance text-body-sm font-normal",
        "[&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4",
        className
      )}
      {...props}
    />
  )
}

function ItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-actions" className={cn("flex items-center gap-2", className)} {...props} />
}

function ItemHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-header" className={cn("flex basis-full items-center justify-between gap-2", className)} {...props} />
}

function ItemFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="item-footer" className={cn("flex basis-full items-center justify-between gap-2", className)} {...props} />
}

export { Item, ItemMedia, ItemContent, ItemActions, ItemGroup, ItemSeparator, ItemTitle, ItemDescription, ItemHeader, ItemFooter }
