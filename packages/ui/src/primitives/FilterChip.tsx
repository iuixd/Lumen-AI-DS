import { forwardRef, type ButtonHTMLAttributes, type MouseEventHandler } from "react";
import { cva } from "class-variance-authority";
import { cn } from "../lib/cn";
import { PlusIcon, XIcon } from "../icons/generated";

/**
 * FilterChip
 * Sourced from the Figma "Buttons" page (Lumen-AI-Design-System, node 581:409): a
 * toggleable pill that represents an addable/removable filter. Unselected,
 * it's outlined with a leading plus icon (an "add this filter" affordance);
 * selected, it fills solid brand and gains a trailing remove (X) icon —
 * confirmed the leading plus icon is KEPT in the selected state via
 * `get_screenshot` on the Selected instance (581:286), since that reads as
 * unusual and wasn't safe to assume from the Figma property names
 * (`chipAddIcon`/`chipDeleteIcon`) alone. Only the `lg` size (36px) is
 * specced — no `size` prop until Figma specs others. Uses `aria-disabled`
 * rather than the native `disabled` attribute, matching the same Buttons
 * page's "02 Accessibility & WCAG 2.1" guidance already followed by Button
 * and SplitButton, so a disabled chip stays keyboard-reachable.
 *
 * The default `PlusIcon` had two separate defects, both fixed 2026-07-16
 * at the icon-source level (`packages/ui/src/icons/svg/plus.svg`,
 * affecting every `PlusIcon` consumer, not just this component): (1) a
 * bordered-square outline around the "+" — a stray extra path
 * ("Stroke 18") left over from its original Iconly-library export; and
 * (2) the "+" itself was far too small and thin — arms spanning ~30% of
 * the icon at a 1.5-unit (of 24) stroke, when the live Figma instance
 * (node `834:7026`, measured pixel-for-pixel from its 16×16 export since
 * `get_design_context` returns it as a flattened image, not vector data)
 * is a bold cross spanning 75% of the icon at a 3-unit stroke — over twice
 * as long and twice as thick.
 *
 * The selected fill binds Button's primary tokens rather than
 * `brand.default`: same value in the light theme, but `brand.default` turns
 * light pink in the dark theme, where white text on it is only 3.39:1.
 *
 * Unselected text uses `button.outline.on-action` for the same reason: in the
 * dark theme `brand.default` is only 4.46:1 on the page background.
 */
const filterChipVariants = cva(
  "inline-flex h-[var(--spacing-36)] items-center justify-center gap-[var(--spacing-6)] whitespace-nowrap rounded-full border-[1.5px] text-button-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-[var(--color-border-focus)] aria-disabled:pointer-events-none aria-disabled:border-[var(--color-chip-disabled-border)] aria-disabled:bg-[var(--color-chip-disabled-bg)] aria-disabled:text-[var(--color-chip-disabled-on-action)]",
  {
    variants: {
      selected: {
        false:
          "border-[var(--color-brand-border-strong)] bg-transparent pl-[var(--spacing-12)] pr-[var(--spacing-16)] text-[var(--color-button-outline-on-action)] hover:border-[var(--color-brand-subtle)] hover:bg-[var(--color-brand-subtle)]",
        true: "border-[var(--color-button-primary-bg)] bg-[var(--color-button-primary-bg)] px-[var(--spacing-12)] text-[var(--color-button-primary-on-action)] hover:border-[var(--color-button-primary-hover-bg)] hover:bg-[var(--color-button-primary-hover-bg)]"
      }
    },
    defaultVariants: { selected: false }
  }
);

export interface FilterChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled"> {
  /** Whether the filter is currently applied — Figma's Selected state. */
  selected?: boolean;
  disabled?: boolean;
  /** Leading icon override — defaults to the Figma-specced plus glyph. */
  icon?: React.ReactNode;
  /** Trailing remove-icon override, shown only when `selected` — defaults to the Figma-specced X glyph. */
  removeIcon?: React.ReactNode;
}

export const FilterChip = forwardRef<HTMLButtonElement, FilterChipProps>(
  ({ className, selected = false, disabled, icon, removeIcon, onClick, children, ...props }, ref) => {
    const handleClick: MouseEventHandler<HTMLButtonElement> = (e) => {
      if (disabled) {
        e.preventDefault();
        return;
      }
      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        type="button"
        {...props}
        aria-pressed={selected}
        aria-disabled={disabled || undefined}
        className={cn(filterChipVariants({ selected }), className)}
        onClick={handleClick}
      >
        {icon ?? <PlusIcon className="size-4 shrink-0" aria-hidden />}
        {children}
        {selected && (removeIcon ?? <XIcon className="size-4 shrink-0" aria-hidden />)}
      </button>
    );
  }
);
FilterChip.displayName = "FilterChip";
