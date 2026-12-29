import type { Meta, StoryObj } from "@storybook/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./Select";

const meta = {
  // Keeps the address from before the groups were by purpose.
  id: "primitives-select",
  title: "Forms/Select",
  component: Select,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "shadcn/ui's own Select (Radix Select), sourced and adapted to Lumen's token system — see docs/shadcn-integration.md §7.8. Promoted to this plain name after Lumen's own hand-built `Select` primitive was retired in its favor. Dark mode follows the global `data-theme` toolbar toggle, not a separate story."
      }
    }
  }
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * False alarm in the axe scan: while the list is open, Radix hides the page
 * behind it (`#storybook-root`) from screen readers and keeps focus inside the
 * list, but axe still counts the trigger there as focusable. Only that element
 * is exempt; the rule still checks everything else. See docs/accessibility.md.
 */
const pageBehindOpenSelect = {
  id: "aria-hidden-focus",
  selector: '[aria-hidden="true"]:not(#storybook-root)'
};

export const Default: Story = {
  render: () => (
    <Select>
      <SelectTrigger className="w-[220px]" aria-label="Fruit">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="orange" disabled>
          Orange (disabled)
        </SelectItem>
      </SelectContent>
    </Select>
  )
};

export const Disabled: Story = {
  render: () => (
    <Select disabled>
      <SelectTrigger className="w-[220px]" aria-label="Fruit">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
      </SelectContent>
    </Select>
  )
};

export const OpenState: Story = {
  parameters: { a11y: { config: { rules: [pageBehindOpenSelect] } } },
  render: () => (
    <Select defaultOpen>
      <SelectTrigger className="w-[220px]" aria-label="Fruit">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
      </SelectContent>
    </Select>
  )
};
