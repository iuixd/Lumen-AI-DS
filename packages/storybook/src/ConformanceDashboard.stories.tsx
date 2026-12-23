import type { Meta, StoryObj } from "@storybook/react";
import { ConformanceDashboard } from "./ConformanceDashboard";

const meta = {
  title: "Governance/Conformance Dashboard",
  component: ConformanceDashboard,
  parameters: { layout: "padded" },
  tags: ["autodocs"]
} satisfies Meta<typeof ConformanceDashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {};
