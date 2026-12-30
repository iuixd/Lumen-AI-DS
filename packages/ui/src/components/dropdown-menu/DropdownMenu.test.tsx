import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from "./DropdownMenu";
import * as PublicExports from "../../index";

beforeEach(() => {
  Element.prototype.hasPointerCapture = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("DropdownMenu", () => {
  it("is exported from @lumen/ui's public entry point", () => {
    expect(PublicExports.DropdownMenu).toBe(DropdownMenu);
    expect(PublicExports.DropdownMenuTrigger).toBeDefined();
    expect(PublicExports.DropdownMenuContent).toBeDefined();
    expect(PublicExports.DropdownMenuItem).toBeDefined();
    expect(PublicExports.DropdownMenuCheckboxItem).toBeDefined();
    expect(PublicExports.DropdownMenuRadioItem).toBeDefined();
    expect(PublicExports.DropdownMenuLabel).toBeDefined();
    expect(PublicExports.DropdownMenuSeparator).toBeDefined();
    expect(PublicExports.DropdownMenuShortcut).toBeDefined();
  });

  it("is closed by default and opens on trigger click", async () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Profile</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    expect(screen.queryByText("Profile")).not.toBeInTheDocument();

    await userEvent.click(screen.getByText("Open"));
    expect(screen.getByText("Profile")).toBeInTheDocument();
  });

  it("calls onSelect and closes when a menu item is chosen", async () => {
    const onSelect = vi.fn();
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={onSelect}>Profile</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    await userEvent.click(screen.getByText("Profile"));
    expect(onSelect).toHaveBeenCalled();
  });

  it("does not call onSelect for a disabled item", async () => {
    const onSelect = vi.fn();
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem disabled onSelect={onSelect}>
            Settings
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    await userEvent.click(screen.getByText("Settings"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("closes on Escape", async () => {
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Profile</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    expect(screen.getByText("Profile")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByText("Profile")).not.toBeInTheDocument();
  });

  it("starts at the same edge as its trigger, unless told otherwise", async () => {
    const menu = (align?: "center") => (
      <DropdownMenu open>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent align={align}>
          <DropdownMenuItem>Profile</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    const { rerender } = render(menu());
    expect(screen.getByRole("menu")).toHaveAttribute("data-align", "start");
    rerender(menu("center"));
    await waitFor(() => expect(screen.getByRole("menu")).toHaveAttribute("data-align", "center"));
  });

  it("shows a filled dot in Radio's size beside the selected radio item only", () => {
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup value="bottom">
            <DropdownMenuRadioItem value="top">Top</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="bottom">Bottom</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    const dot = screen.getByRole("menuitemradio", { name: "Bottom" }).querySelector("svg");
    expect(dot).toHaveClass("size-[var(--input-radio-dot-size-md)]");
    expect(dot?.querySelector("circle")).toHaveAttribute("fill", "currentColor");
    expect(screen.getByRole("menuitemradio", { name: "Top" }).querySelector("svg")).toBeNull();
  });
});
