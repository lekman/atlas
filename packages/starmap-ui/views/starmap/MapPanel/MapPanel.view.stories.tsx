import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { MapPanel } from "./MapPanel.view";

const meta = {
  title: "Star Map/Map Panel",
  component: MapPanel,
  tags: ["autodocs"],
  args: {
    id: "controls",
    label: "Controls",
    corner: "top-right",
    collapsed: false,
    still: true,
    onToggle: () => undefined,
    children: "View, detail and pace.",
  },
  render: (args) => {
    const [collapsed, setCollapsed] = useState(args.collapsed);
    return (
      <StoryTheme height={240}>
        <MapPanel
          {...args}
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
        />
      </StoryTheme>
    );
  },
} satisfies Meta<typeof MapPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Open: the label and the square close button in one header; closing leaves a pill in the corner, which opens it again. */
export const Open: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Hide Controls" }),
    );
    await expect(
      canvas.getByRole("button", { name: "Show Controls" }),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Show Controls" }),
    );
    await expect(
      canvas.getByRole("region", { name: "Controls" }),
    ).toBeVisible();
  },
};

/** Collapsed: only the pill shows. */
export const Collapsed: Story = {
  args: { collapsed: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Show Controls" }),
    ).toBeVisible();
  },
};
