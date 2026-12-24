import { useRef, useState, type MutableRefObject } from "react";

/** Moves focus to `element` if it is still on the page. Returns whether it took focus. */
export function restoreFocus(element: HTMLElement | null): boolean {
  if (!element?.isConnected) return false;
  element.focus({ preventScroll: true });
  return element.ownerDocument.activeElement === element;
}

type OpenerRef = MutableRefObject<HTMLElement | null>;

/**
 * Records the element that had focus when a modal overlay opened. Render it
 * inside Radix's `Dialog.Overlay`: that mounts once per opening, before
 * anything in the content can take focus (`autoFocus` included), and only
 * for modal dialogs. Non-modal ones keep Radix's own behavior, because their
 * users may have deliberately moved focus elsewhere before closing.
 */
export function OpenerCapture({ openerRef }: { openerRef: OpenerRef }) {
  useState(() => {
    const active = typeof document === "undefined" ? null : document.activeElement;
    openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
  });
  return null;
}

/**
 * Returns focus to the opener when a Radix Dialog closes. Radix only returns
 * it to a registered `Dialog.Trigger`, so a dialog opened from app state
 * (`open`/`onOpenChange`) would otherwise drop focus on `<body>`. Falls back
 * to Radix's behavior when the opener is unknown or gone, and does nothing
 * when the caller's own handler calls `preventDefault()`.
 */
export function useReturnFocus(onCloseAutoFocus?: (event: Event) => void) {
  const openerRef: OpenerRef = useRef<HTMLElement | null>(null);
  return {
    openerRef,
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event);
      if (!event.defaultPrevented && restoreFocus(openerRef.current)) event.preventDefault();
      openerRef.current = null;
    }
  };
}
