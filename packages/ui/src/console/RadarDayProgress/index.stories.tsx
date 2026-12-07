import type { Meta, StoryObj } from "@storybook/react-vite";

import { RadarProgress } from "../radar-day";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { STORY_NOW, storyMorning, storyStates } from "../stories/radar-day";
import { RadarDayProgress } from ".";

const brief = storyMorning.brief!;

const meta = {
  title: "Components/Radar Redesign/Day Progress",
  tags: ["autodocs"],
  component: RadarDayProgress,
  args: {
    load: brief.load,
    progress: RadarProgress.of(brief, storyStates),
    updatedAt: STORY_NOW,
  },
  render: (args) => (
    <ConsoleComponentFrame width={720}>
      <RadarDayProgress {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarDayProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One task done, one moved by the brief, two open. */
export const MidMorning: Story = {};

/** Late afternoon: three done, one moved, one ore short of the plan. */
export const LateAfternoon: Story = {
  args: {
    progress: RadarProgress.of(brief, {
      "cut-over": "done",
      webhooks: "done",
      "tls-slice-two": "merged",
      "device-kpis": "todo",
    }),
  },
};
