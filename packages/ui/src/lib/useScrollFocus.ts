import { useEffect, useState, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

/** Focus indicator for a scroll container. An inset outline, because the content's own background would cover an inset ring. */
export const scrollFocusClassName =
  "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

/**
 * Tells whether a scroll container must itself be a Tab stop: its content
 * overflows, and nothing inside it can take focus and scroll it that way.
 * Chromium applies the same rule natively; other browsers may not, which
 * leaves keyboard users unable to reach the hidden content.
 */
export function useScrollFocus(ref: RefObject<HTMLElement>): boolean {
  const [needsFocus, setNeedsFocus] = useState(false);

  // No dependency list: new children can change the answer without a resize.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const overflows =
        element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1;
      setNeedsFocus(overflows && !element.querySelector(FOCUSABLE));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    for (const child of Array.from(element.children)) observer.observe(child);
    return () => observer.disconnect();
  });

  return needsFocus;
}
