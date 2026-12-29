import type { Meta, StoryObj } from "@storybook/react";
import { TextLink } from "./TextLink";

const meta = {
  // Keeps the address from before the groups were by purpose.
  id: "primitives-textlink",
  title: "Navigation/TextLink",
  component: TextLink,
  tags: ["autodocs"],
  parameters: {
    docs: { description: { component: "Maps to the Figma \"Text Link\" component set." } }
  },
  args: { children: "View documentation", href: "#" }
} satisfies Meta<typeof TextLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** For links outside running text, such as breadcrumbs and footer navigation. */
export const UnderlineOnHover: Story = {
  args: { underline: "hover" }
};

export const InSentence: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <p className="text-body-md text-[var(--color-text-body)]">
      Don&apos;t have an account? <TextLink href="#">Sign up</TextLink>
    </p>
  )
};
