import { useCallback, useEffect, useState } from "react";

/** How long a copy button shows "Copied" (ms). */
const COPIED_MS = 2000;

/**
 * Returns whether to show "Copied", and a function that shows it for a moment.
 * The timer belongs to an effect, so it stops when the component is removed,
 * even when a slow clipboard finishes after that.
 */
export function useCopied(): [copied: boolean, showCopied: () => void] {
  // A new object for each copy, so copying again restarts the time.
  const [copy, setCopy] = useState<object | null>(null);
  useEffect(() => {
    if (!copy) return;
    const timer = setTimeout(() => setCopy(null), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copy]);
  return [copy !== null, useCallback(() => setCopy({}), [])];
}
