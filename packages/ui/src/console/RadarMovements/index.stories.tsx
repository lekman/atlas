import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyFinance } from "../stories/radar-day";
import { RadarMovements } from ".";

const meta = {
  title: "Components/Radar Redesign/Movements",
  tags: ["autodocs"],
  component: RadarMovements,
  args: {
    movements: storyFinance.movements,
    bank: storyFinance.bank,
    note: storyFinance.movementsNote,
  },
  render: (args) => (
    <ConsoleComponentFrame width={420}>
      <RadarMovements {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarMovements>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The accounts, the total and the latest money in and out. */
export const Bank: Story = {};
