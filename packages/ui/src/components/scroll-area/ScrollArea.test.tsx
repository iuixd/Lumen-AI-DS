import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ScrollArea } from "./ScrollArea";
import * as PublicExports from "../../index";

/** jsdom has no layout, so give every element content taller than itself. */
function mockOverflow() {
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(500);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
}

afterEach(() => vi.restoreAllMocks());

describe("ScrollArea", () => {
  it("is exported from @lumen/ui's public entry point", () => {
    expect(PublicExports.ScrollArea).toBe(ScrollArea);
    expect(PublicExports.ScrollBar).toBeDefined();
  });

  it("renders its children inside the scrollable viewport", () => {
    render(
      <ScrollArea data-testid="scroll-area">
        <div>scrollable content</div>
      </ScrollArea>
    );
    expect(screen.getByText("scrollable content")).toBeInTheDocument();
    expect(screen.getByTestId("scroll-area")).toBeInTheDocument();
  });

  it("merges consumer className with its base classes", () => {
    render(
      <ScrollArea data-testid="scroll-area" className="h-72 w-48">
        content
      </ScrollArea>
    );
    expect(screen.getByTestId("scroll-area").className).toContain("h-72");
  });

  it("makes an overflowing viewport a named Tab stop", () => {
    mockOverflow();
    render(<ScrollArea aria-label="Tags">Content</ScrollArea>);
    expect(screen.getByRole("group", { name: "Tags" })).toHaveAttribute("tabindex", "0");
  });

  it("adds no Tab stop when the content fits or is focusable itself", () => {
    const { unmount } = render(<ScrollArea aria-label="Tags">Content</ScrollArea>);
    expect(screen.getByRole("group", { name: "Tags" })).not.toHaveAttribute("tabindex");
    unmount();
    mockOverflow();
    render(
      <ScrollArea aria-label="Tags">
        <button type="button">Open</button>
      </ScrollArea>
    );
    expect(screen.getByRole("group", { name: "Tags" })).not.toHaveAttribute("tabindex");
  });

  it("leaves the name on a root that has its own role", () => {
    render(
      <ScrollArea role="region" aria-label="Tags">
        Content
      </ScrollArea>
    );
    expect(screen.getByRole("region", { name: "Tags" })).toBeInTheDocument();
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });
});
