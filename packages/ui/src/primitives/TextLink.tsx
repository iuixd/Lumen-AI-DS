import { forwardRef, type AnchorHTMLAttributes } from "react";
import { cn } from "../lib/cn";

export interface TextLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /**
   * When the underline shows. Keep `"always"` for a link inside text, where
   * color alone must not set it apart. `"hover"` is for links that stand on
   * their own, such as breadcrumbs and footer navigation.
   */
  underline?: "always" | "hover";
}

/** Maps to Figma "Text Link" component set. */
export const TextLink = forwardRef<HTMLAnchorElement, TextLinkProps>(
  ({ className, children, underline = "always", ...props }, ref) => (
    <a
      ref={ref}
      className={cn(
        "text-[var(--color-text-link)] underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] rounded-sm",
        underline === "always" ? "underline" : "hover:underline",
        className
      )}
      {...props}
    >
      {children}
    </a>
  )
);
TextLink.displayName = "TextLink";
