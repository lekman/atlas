// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyClientName, storyEvening } from "../stories/radar-day";
import { RadarDaysHaul } from ".";

const meta = {
  title: "Components/Radar Redesign/Days Haul",
  tags: ["autodocs"],
  component: RadarDaysHaul,
  args: { wrap: storyEvening.wrap!, clientName: storyClientName },
  render: (args) => (
    <ConsoleComponentFrame width={480}>
      <RadarDaysHaul {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarDaysHaul>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The wrap: done, moved and held tasks, the promise and tomorrow. */
export const AfterTheWrap: Story = {};

/** Before the wrap runs, the area says when it fills in. */
export const BeforeTheWrap: Story = { args: { wrap: null } };
