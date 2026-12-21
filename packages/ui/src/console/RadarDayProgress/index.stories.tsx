// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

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
    reason: brief.load.reason,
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

/** With no recent read of the worklist, the bar says so rather than claim a time. */
export const NotReadLately: Story = {
  args: { updatedAt: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Task states not read lately")).toBeVisible();
  },
};
