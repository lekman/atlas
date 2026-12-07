import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  storyClientName,
  storyClientOrder,
  storyFinance,
} from "../stories/radar-day";
import { RadarFinancePanel } from ".";

const meta = {
  title: "Components/Radar Redesign/Finance Panel",
  tags: ["autodocs"],
  component: RadarFinancePanel,
  args: {
    finance: storyFinance,
    clientOrder: storyClientOrder,
    clientName: storyClientName,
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
