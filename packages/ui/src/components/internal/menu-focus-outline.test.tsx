import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuTrigger
} from "./context-menu";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from "./dropdown-menu";
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSub,
  MenubarSubTrigger,
  MenubarTrigger
} from "./menubar";

beforeEach(() => {
  Element.prototype.hasPointerCapture = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

const menus: [string, ReactElement, number][] = [
  [
    "DropdownMenu",
    <DropdownMenu open>
      <DropdownMenuTrigger>Open</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Action</DropdownMenuItem>
        <DropdownMenuCheckboxItem>Checkbox</DropdownMenuCheckboxItem>
        <DropdownMenuRadioGroup value="a">
          <DropdownMenuRadioItem value="a">Radio</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Submenu</DropdownMenuSubTrigger>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>,
    4
  ],
  [
    "Menubar",
    <Menubar value="file">
      <MenubarMenu value="file">
        <MenubarTrigger>Open</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Action</MenubarItem>
          <MenubarCheckboxItem>Checkbox</MenubarCheckboxItem>
          <MenubarRadioGroup value="a">
            <MenubarRadioItem value="a">Radio</MenubarRadioItem>
          </MenubarRadioGroup>
          <MenubarSub>
            <MenubarSubTrigger>Submenu</MenubarSubTrigger>
          </MenubarSub>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>,
    5
  ],
  [
    "ContextMenu",
    <ContextMenu>
      <ContextMenuTrigger>Open</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Action</ContextMenuItem>
        <ContextMenuCheckboxItem>Checkbox</ContextMenuCheckboxItem>
        <ContextMenuRadioGroup value="a">
          <ContextMenuRadioItem value="a">Radio</ContextMenuRadioItem>
        </ContextMenuRadioGroup>
        <ContextMenuSub>
          <ContextMenuSubTrigger>Submenu</ContextMenuSubTrigger>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>,
    4
  ]
];

describe("menu items in high contrast mode", () => {
  // `outline-none` is a transparent outline, which high contrast mode draws.
  it.each(menus)("%s has an outline only on the item with focus", (name, menu, count) => {
    render(menu);
    if (name === "ContextMenu") fireEvent.contextMenu(screen.getByText("Open"));
    const items = document.querySelectorAll('[role^="menuitem"]');
    expect(items).toHaveLength(count);
    items.forEach((item) => {
      expect(item).toHaveClass("focus:outline-none");
      expect(item).not.toHaveClass("outline-none");
    });
  });
});
