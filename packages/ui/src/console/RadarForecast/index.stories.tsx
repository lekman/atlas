import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyClientName, storyFinance } from "../stories/radar-day";
import { RadarForecast } from ".";

const meta = {
  title: "Components/Radar Redesign/Forecast",
  tags: ["autodocs"],
  component: RadarForecast,
  args: { rows: storyFinance.forecast, unit: "£", clientName: storyClientName },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <RadarForecast {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarForecast>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Hours logged and still estimated per client, with what they earn. */
export const ThisMonth: Story = {};
