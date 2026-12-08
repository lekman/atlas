import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyFinance } from "../stories/radar-day";
import { RadarHoursTable } from ".";

const meta = {
  title: "Components/Radar Redesign/Hours Table",
  tags: ["autodocs"],
  component: RadarHoursTable,
  args: {
    months: storyFinance.hoursByMonth,
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <RadarHoursTable {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarHoursTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Six months of hours per client, most hours first, with a total row. */
export const SixMonths: Story = {};
