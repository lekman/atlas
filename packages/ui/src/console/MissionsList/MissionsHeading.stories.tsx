import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MissionsHeading } from "./MissionsHeading";

const meta = {
  title: "Components/Console/Missions List/Heading",
  tags: ["autodocs"],
  component: MissionsHeading,
  args: {
    scopeName: null,
    onScope: fn(),
    triage: "send",
    ungraded: 2,
    onTriage: fn(),
    saved: "order",
    onSaved: fn(),
    range: "today",
    view: "list",
    onRangeChange: fn(),
    onViewChange: fn(),
    dayScope: {
      title: "Today's scope",
      scope: {
        count: 4,
        bySize: { XS: 0, S: 2, M: 1, L: 0, XL: 0 },
        ungraded: 1,
        blocked: 0,
        meetingMinutes: 30,
      },
    },
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <MissionsHeading {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Today's order with today's scope under the switches. */
export const TodaysOrder: Story = {
  name: "Today's Order",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("region", { name: "Today's scope" }),
    ).toBeVisible();
  },
};

/** Waiting on me has no day's scope. */
export const WaitingOnMe: Story = {
  name: "Waiting on Me",
  args: { saved: "waiting", dayScope: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByRole("region", { name: "Today's scope" }),
    ).toBeNull();
  },
};
