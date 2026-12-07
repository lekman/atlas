import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  storyClientName,
  storyClientOrder,
  storyFinance,
} from "../stories/radar-day";
import { RadarHoursTable } from ".";

const meta = {
  title: "Components/Radar Redesign/Hours Table",
  tags: ["autodocs"],
  component: RadarHoursTable,
  args: {
    months: storyFinance.hoursByMonth,
    clientOrder: storyClientOrder,
    clientName: storyClientName,
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <RadarHoursTable {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarHoursTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Three months of hours per client, with a total row. */
export const ThreeMonths: Story = {};
