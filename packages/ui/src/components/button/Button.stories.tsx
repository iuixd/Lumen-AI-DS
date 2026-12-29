import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./Button";

const meta = {
  // Keeps the address from before the groups were by purpose.
  id: "primitives-button",
  title: "Actions/Button",
  component: Button,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Framework-neutral Button contract, implemented in React. Prefer `primary`/`secondary`/`outline`/`ghost`/`destructive`/`neutral`/`neutral-solid` and `sm`/`md`/`lg`/`xl`; `default`, `accent`, `link`, and `icon` remain compatibility extensions. The live Figma component set is node `1174:1349` (seven styles, four states, `md` only)."
      }
    }
  },
  args: { children: "Button" }
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary">Primary</Button>
      <Button variant="accent">Accent (legacy)</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="link">Link</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="neutral">Neutral</Button>
      <Button variant="neutral-solid">Neutral Solid</Button>
    </div>
  )
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm">Small</Button>
      <Button size="md">Medium</Button>
      <Button size="lg">Large</Button>
      <Button size="xl">Extra Large</Button>
    </div>
  )
};

export const IconPositions: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button iconStart={<span aria-hidden>←</span>}>Previous</Button>
      <Button iconEnd={<span aria-hidden>→</span>}>Next</Button>
      <Button size="icon" aria-label="Add item">
        <span aria-hidden>+</span>
      </Button>
    </div>
  )
};

export const Disabled: Story = {
  args: { disabled: true }
};
