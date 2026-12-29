import type { Meta, StoryObj } from "@storybook/react";
import { ColorRolesPage } from "./foundations/ColorRolesPage";
import { FontFamiliesPage } from "./foundations/FontFamiliesPage";
import { MotionPage } from "./foundations/MotionPage";
import { OpacityPage } from "./foundations/OpacityPage";
import { PalettesPage } from "./foundations/PalettesPage";
import { RadiusPage } from "./foundations/RadiusPage";
import { SizePage } from "./foundations/SizePage";
import { TypographyPage } from "./foundations/TypographyPage";

// The sidebar shows the pages in `foundations/`, which have no addon panel.
// "!dev" keeps the stories out of the sidebar; their addresses still work, and
// the accessibility scan covers them. "autodocs" keeps the old Docs address.
const meta = {
  title: "Foundations",
  tags: ["autodocs", "!dev"],
  parameters: { layout: "fullscreen" }
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Palettes: Story = { render: () => <PalettesPage /> };
export const FontFamilies: Story = { render: () => <FontFamiliesPage /> };
export const ColorRoles: Story = { render: () => <ColorRolesPage /> };
export const Typography: Story = { render: () => <TypographyPage /> };
export const Radius: Story = { render: () => <RadiusPage /> };
export const Motion: Story = { render: () => <MotionPage /> };
export const Size: Story = { render: () => <SizePage /> };
export const Opacity: Story = { render: () => <OpacityPage /> };
