import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn and shadows", () => {
  const menu = "shadow-[shadow:var(--shadow-menu-default)]";

  it.each(["shadow-none", "shadow-[shadow:var(--shadow-elevation-sm)]"])(
    "lets a later %s replace a shadow token",
    (later) => expect(cn(menu, later)).toBe(later)
  );

  it("keeps a shadow token next to a shadow color and a focus ring", () => {
    const classes = `${menu} shadow-red-500 focus-visible:ring-2`;
    expect(cn(classes)).toBe(classes);
  });
});
