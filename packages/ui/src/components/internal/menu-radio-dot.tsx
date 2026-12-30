/**
 * The dot beside the selected radio item of Menubar, DropdownMenu, and
 * ContextMenu, in the size of `Radio`'s dot. An SVG, not a filled box, because
 * Windows high contrast removes background colors.
 */
export function MenuRadioDot() {
  return (
    <svg viewBox="0 0 8 8" aria-hidden="true" className="size-[var(--input-radio-dot-size-md)]">
      <circle cx="4" cy="4" r="4" fill="currentColor" />
    </svg>
  );
}
