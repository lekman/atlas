import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyFinance } from "../stories/radar-day";
import { RadarFinancePanel } from ".";

const meta = {
  title: "Components/Radar Redesign/Finance Panel",
  tags: ["autodocs"],
  component: RadarFinancePanel,
  args: {
    finance: storyFinance,
  },
  render: (args) => (
    <ConsoleComponentFrame width={1100}>
      <div className="console-radar-dashboard">
        <RadarFinancePanel {...args} />
      </div>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarFinancePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The whole pack with Admin's tax warning on top. */
export const WithAWarning: Story = {};

/** A pack with nothing to warn about. */
export const AllClear: Story = {
  args: { finance: { ...storyFinance, warning: null } },
};

/** A newer pack was there but could not be read: Finance says the figures come from an older one. */
export const NewerPackUnreadable: Story = {
  args: { finance: { ...storyFinance, warning: null, newerUnreadable: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(/A newer pack could not be read/),
    ).toBeVisible();
  },
};
