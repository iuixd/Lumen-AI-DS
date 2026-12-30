"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { type DialogProps } from "@radix-ui/react-dialog"
import { Command as CommandPrimitive, useCommandState } from "cmdk"
import { SearchIcon } from "../../icons/generated/SearchIcon"

import { cn } from "../../lib/cn"
import { Dialog, DialogContent, DialogTitle } from "./dialog"

/**
 * Adapted from shadcn/ui's Command (new-york style) — internal to
 * @lumen/ui. Command was the very first component adopted in this
 * integration (see docs/shadcn-integration.md), before the "no
 * lucide-react import should survive adaptation" and "bare `text-sm`/
 * `text-xs` -> `body-sm`/`label-sm`" conventions were established by later
 * batches — this file was never revisited, so it drifted from every
 * component adopted since. Found and fixed during the 2026-07-24 parity
 * audit (see docs/shadcn-integration.md §7.10):
 * - lucide-react's `Search` replaced with Lumen's own generated `SearchIcon`
 * - `CommandInput`'s `text-sm` replaced with `input-md` (it's a real
 *   `<input>`, matching `Input.tsx`'s own established type-scale convention
 *   rather than the generic menu-item `body-sm` mapping)
 * - `CommandEmpty`/`CommandItem`'s `text-sm` replaced with `body-sm`,
 *   matching `DropdownMenuItem`/`ContextMenuItem`'s own convention
 * - `CommandGroup`'s heading `text-xs` and `CommandShortcut`'s `text-xs`
 *   replaced with `label-sm`, matching `DropdownMenuShortcut`'s convention
 *
 * Accessibility changes: a listbox may only contain options and groups, but
 * cmdk puts the empty message and separators inside it.
 * - `CommandEmpty` renders into a status region that `CommandList` keeps
 *   right after the listbox, so screen readers announce the message
 * - `CommandSeparator` is decorative and hidden from screen readers (cmdk's
 *   own always sets `role="separator"`)
 */

/** The status region of the enclosing `CommandList`; `undefined` outside one. */
const CommandStatusContext = React.createContext<HTMLElement | null | undefined>(undefined)

const Command = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive>
>(({ className, label = "Command menu", ...props }, ref) => (
  <CommandPrimitive
    ref={ref}
    label={label}
    className={cn(
      "flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground",
      className
    )}
    {...props}
  />
))
Command.displayName = CommandPrimitive.displayName

const CommandDialog = ({
  children,
  label = "Command menu",
  ...props
}: DialogProps & {
  /** Names the dialog and its search field for screen readers. */
  label?: string
}) => {
  return (
    <Dialog {...props}>
      <DialogContent className="overflow-hidden p-0">
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <Command label={label} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-group]]:px-2 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]_svg]:h-5 [&_[cmdk-item]_svg]:w-5">
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  )
}

/**
 * cmdk selects the first option by itself, but tells a screen reader only after
 * an arrow key. Enter would then run a command that was never announced.
 */
function useFirstOption(ref: React.ForwardedRef<HTMLInputElement>) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const announced = useCommandState((state) => state.selectedItemId)
  useCommandState((state) => state.value)
  React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement)
  React.useEffect(() => {
    if (announced) return
    const input = inputRef.current
    const option = input
      ?.closest("[cmdk-root]")
      ?.querySelector('[cmdk-item][aria-selected="true"]')
    if (option?.id) input?.setAttribute("aria-activedescendant", option.id)
    else input?.removeAttribute("aria-activedescendant")
  })
  return inputRef
}

const CommandInput = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Input>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>
>(({ className, ...props }, ref) => (
  <div
    className="flex items-center border-b px-3 has-[:focus-visible]:border-ring has-[:focus-visible]:shadow-[inset_0_-2px_0_0_var(--color-border-focus)]"
    cmdk-input-wrapper=""
  >
    <SearchIcon className="mr-2 h-4 w-4 shrink-0 opacity-50" />
    <CommandPrimitive.Input
      ref={useFirstOption(ref)}
      className={cn(
        "flex h-10 w-full rounded-md bg-transparent py-3 text-input-md focus:outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  </div>
))

CommandInput.displayName = CommandPrimitive.Input.displayName

const CommandList = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>
>(({ className, ...props }, ref) => {
  const [status, setStatus] = React.useState<HTMLElement | null>(null)
  return (
    <CommandStatusContext.Provider value={status}>
      <CommandPrimitive.List
        ref={ref}
        className={cn("max-h-[300px] overflow-y-auto overflow-x-hidden", className)}
        {...props}
      />
      <div ref={setStatus} role="status" />
    </CommandStatusContext.Provider>
  )
})

CommandList.displayName = CommandPrimitive.List.displayName

const CommandEmpty = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Empty>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>
>((props, ref) => {
  const status = React.useContext(CommandStatusContext)
  const message = (
    <CommandPrimitive.Empty
      ref={ref}
      className="py-6 text-center text-body-sm"
      {...props}
    />
  )
  if (status === undefined) return message
  return status && createPortal(message, status)
})

CommandEmpty.displayName = CommandPrimitive.Empty.displayName

const CommandGroup = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Group>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.Group
    ref={ref}
    className={cn(
      "overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-label-sm [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground",
      className
    )}
    {...props}
  />
))

CommandGroup.displayName = CommandPrimitive.Group.displayName

const CommandSeparator = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Separator>
>(({ className, alwaysRender = false, ...props }, ref) => {
  const isSearching = useCommandState((state) => Boolean(state.search))
  // Same as cmdk: filtering reorders the groups, so separators go away.
  if (isSearching && !alwaysRender) return null
  return (
    <div
      ref={ref}
      cmdk-separator=""
      aria-hidden="true"
      className={cn("-mx-1 h-px bg-border", className)}
      {...props}
    />
  )
})
CommandSeparator.displayName = CommandPrimitive.Separator.displayName

const CommandItem = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex cursor-default gap-2 select-none items-center rounded-sm px-2 py-1.5 text-body-sm data-[selected=true]:outline-none data-[selected=true]:-outline-offset-2 data-[disabled=true]:pointer-events-none data-[selected=true]:bg-accent [[cmdk-root]:has([cmdk-input]:focus-visible)_&[data-selected=true]]:ring-2 [[cmdk-root]:has([cmdk-input]:focus-visible)_&[data-selected=true]]:ring-inset [[cmdk-root]:has([cmdk-input]:focus-visible)_&[data-selected=true]]:ring-ring data-[selected=true]:text-accent-foreground data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
      className
    )}
    {...props}
  />
))

CommandItem.displayName = CommandPrimitive.Item.displayName

const CommandShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => {
  return (
    <span
      className={cn(
        "ml-auto text-label-sm tracking-widest text-muted-foreground [[data-selected=true]>&]:text-accent-foreground",
        className
      )}
      {...props}
    />
  )
}
CommandShortcut.displayName = "CommandShortcut"

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
}
