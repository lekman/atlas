import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

import type { CalendarSpan } from "../radar-day";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  STORY_NOW,
  storyClientName,
  storyMeetings,
} from "../stories/radar-day";
import { RadarCalendar } from ".";

const meta = {
  title: "Components/Radar Redesign/Calendar",
  tags: ["autodocs"],
  component: RadarCalendar,
  args: {
    meetings: storyMeetings,
    now: STORY_NOW,
    span: "week",
    onSpan: () => {},
    selectedId: null,
    onSelect: () => {},
    clientName: storyClientName,
  },
  render: function Render(args) {
    const [span, setSpan] = useState<CalendarSpan | null>(args.span);
    const [selectedId, setSelectedId] = useState(args.selectedId);
    return (
      <ConsoleComponentFrame width={args.span === "day" ? 402 : 1100}>
        <RadarCalendar
          {...args}
          span={span}
          onSpan={setSpan}
          selectedId={selectedId}
          onSelect={(m) => setSelectedId(m.id)}
        />
      </ConsoleComponentFrame>
    );
  },
} satisfies Meta<typeof RadarCalendar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The whole week: overlapping meetings share a column, the offsite sits in the all-day row, a line marks now. */
export const Week: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("listitem", { name: "Now, 09:40" }),
    ).toBeInTheDocument();
    await expect(canvas.getByText("Studio offsite")).toBeInTheDocument();
  },
};

/** Today on a phone; Week switches to the working week. */
export const Day: Story = {
  args: { span: "day" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByRole("heading", { name: /Mon 9 Mar/ }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Week" }));
    await expect(
      canvas.getByRole("heading", { name: /Mon 9 Mar/ }),
    ).toBeInTheDocument();
  },
};

/** With no span picked, a wide calendar opens on the week, Monday to Sunday. */
export const FollowsItsWidth: Story = {
  args: { span: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Week" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(
      canvas.getByRole("heading", { name: /Sun 15 Mar/ }),
    ).toBeInTheDocument();
  },
};

/** A meeting picked shows its block outlined. */
export const Picked: Story = { args: { selectedId: "m6" } };
