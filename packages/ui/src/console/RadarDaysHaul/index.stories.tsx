// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, within } from "storybook/test";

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

/** During the day, the haul counts from the task log: tasks closed, XP and pull requests merged. */
export const DuringTheDay: Story = {
  name: "During the Day",
  args: {
    wrap: null,
    live: {
      done: [
        {
          ref: "db:31",
          title: "Cut the depots over to the new scanner API",
          customer: "kestrel",
          doneOn: "2026-03-12",
          value: "high",
          pullRequests: ["kestrel/depots#41"],
        },
        {
          ref: "db:32",
          title: "Answer the consent screen question",
          customer: "halcyon",
          doneOn: "2026-03-12",
          value: "medium",
        },
      ],
      xp: 5,
      pullRequests: 1,
    },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "2 tasks closed · 5 XP · 1 pull request merged",
      ),
    ).toBeVisible();
  },
};

/** Nothing closed yet today: the counter starts at nought. */
export const NothingYet: Story = {
  name: "Nothing Yet",
  args: { wrap: null, live: { done: [], xp: 0, pullRequests: 0 } },
};
