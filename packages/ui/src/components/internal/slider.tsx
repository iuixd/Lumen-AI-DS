"use client"

import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "../../lib/cn"

/**
 * Adapted from shadcn/ui's Slider (new-york style) — internal to
 * @lumen/ui. Changes from the generated source:
 * - imports resolve via this repo's existing relative-import convention
 * - track's `bg-primary/20` and thumb's `border-primary/50` replaced with
 *   solid bridged colors (`bg-muted` for the unfilled track, matching
 *   Progress's own track; `border-primary` for the thumb): this repo's
 *   bridged colors are raw hex, not the `<alpha-value>`-templated HSL
 *   channels Tailwind's opacity modifiers are designed around
 * - fixes a real bug in the generated source: it hardcodes a single
 *   `<SliderPrimitive.Thumb>`, so a range slider (`value`/`defaultValue`
 *   with more than one number) only gets one draggable handle even though
 *   Radix's own primitive fully supports one thumb per value — renders one
 *   `Thumb` per entry in `value`/`defaultValue` instead
 * - fixes a second one: `aria-label`/`aria-labelledby` stayed on the root,
 *   which has no role, so the thumb (the element with `role="slider"`) had
 *   no accessible name. A single thumb now takes the name itself; with
 *   several, the root becomes a named group and each thumb keeps its own
 *   name (`thumbLabels`, or Radix's "Minimum"/"Maximum")
 */
interface SliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  /** Accessible name for each thumb, in value order. Use it on range sliders, e.g. `["Lowest price", "Highest price"]`. */
  thumbLabels?: string[]
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  SliderProps
>(({ className, value, defaultValue, thumbLabels, "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby, ...props }, ref) => {
  const values = value ?? defaultValue ?? [0];
  const isSingle = values.length === 1;
  // Leaves the attribute out when there is no name: an explicit `undefined`
  // would erase the "Minimum"/"Maximum" names Radix adds by itself.
  const thumbName = (index: number) => {
    const label = thumbLabels?.[index] ?? (isSingle ? ariaLabel : undefined);
    return {
      ...(label && { "aria-label": label }),
      ...(isSingle && ariaLabelledby && { "aria-labelledby": ariaLabelledby })
    };
  };
  const isNamedGroup = !isSingle && Boolean(ariaLabel || ariaLabelledby);
  return (
    <SliderPrimitive.Root
      ref={ref}
      value={value}
      defaultValue={defaultValue}
      className={cn("relative flex w-full touch-none select-none items-center", className)}
      role={isNamedGroup ? "group" : undefined}
      aria-label={isSingle ? undefined : ariaLabel}
      aria-labelledby={isSingle ? undefined : ariaLabelledby}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-muted forced-colors:border">
        {/* High contrast mode removes background colors, but keeps system colors. */}
        <SliderPrimitive.Range className="absolute h-full bg-primary forced-colors:bg-[color:Highlight]" />
      </SliderPrimitive.Track>
      {values.map((_, index) => (
        <SliderPrimitive.Thumb
          key={index}
          // Radix only skips a disabled thumb; it does not tell a screen reader.
          aria-disabled={props.disabled || undefined}
          {...thumbName(index)}
          className="block h-4 w-4 rounded-full border border-primary bg-background shadow transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        />
      ))}
    </SliderPrimitive.Root>
  );
})
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
