import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger
} from "./DropdownMenu";
import { Button } from "../button/Button";

const meta = {
  // Keeps the address from before the groups were by purpose.
  id: "composite-dropdownmenu",
  title: "Menus and overlays/DropdownMenu",
  component: DropdownMenu,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Trigger-anchored action/selection menu, sourced from shadcn/ui (Radix DropdownMenu) and adapted to Lumen's token system — see docs/shadcn-integration.md. Dark mode follows the global `data-theme` toolbar toggle, not a separate story."
      }
    }
  }
} satisfies Meta<typeof DropdownMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * False alarm in the axe scan: while the menu is open, Radix hides the page
 * behind it (`#storybook-root`) from screen readers and keeps focus inside the
 * menu, but axe still counts the trigger there as focusable. Only that element
 * is exempt; the rule still checks everything else. See docs/accessibility.md.
 */
const pageBehindOpenMenu = {
  id: "aria-hidden-focus",
  selector: '[aria-hidden="true"]:not(#storybook-root)'
};

/**
 * False alarm in the axe scan: a long menu has no Tab stop of its own, but the
 * arrow, Home, and End keys move through its items and scroll it. Only menus
 * are exempt; the rule still checks every other scrollable region.
 */
const scrollableMenu = {
  id: "scrollable-region-focusable",
  selector: '*:not(select, textarea, [role="menu"])'
};

export const Default: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary">Open menu</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>My account</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          Profile
          <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem>Billing</DropdownMenuItem>
        <DropdownMenuItem disabled>Settings (disabled)</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
};

export const CheckboxItems: Story = {
  parameters: { a11y: { config: { rules: [pageBehindOpenMenu] } } },
  render: function Render() {
    const [showStatusBar, setShowStatusBar] = useState(true);
    const [showActivityBar, setShowActivityBar] = useState(false);
    return (
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary">View</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuCheckboxItem checked={showStatusBar} onCheckedChange={setShowStatusBar}>
            Status Bar
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem checked={showActivityBar} onCheckedChange={setShowActivityBar}>
            Activity Bar
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
};

export const RadioItems: Story = {
  parameters: { a11y: { config: { rules: [pageBehindOpenMenu] } } },
  render: function Render() {
    const [position, setPosition] = useState("bottom");
    return (
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary">Panel position</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup value={position} onValueChange={setPosition}>
            <DropdownMenuRadioItem value="top">Top</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="bottom">Bottom</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="right">Right</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
};

export const LongContent: Story = {
  parameters: { a11y: { config: { rules: [pageBehindOpenMenu, scrollableMenu] } } },
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary">All records</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="max-h-64">
        {Array.from({ length: 20 }, (_, i) => (
          <DropdownMenuItem key={i}>Record {i + 1}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
};
