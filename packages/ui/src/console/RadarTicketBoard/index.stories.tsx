import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyClientName, storyTickets } from "../stories/radar-day";
import { RadarTicketBoard } from ".";

const meta = {
  title: "Components/Radar Redesign/Ticket Board",
  tags: ["autodocs"],
  component: RadarTicketBoard,
  args: {
    tickets: storyTickets,
    clientName: storyClientName,
    onPlan: fn(),
    onOpenTask: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={1100}>
      <div className="console-radar-dashboard">
        <RadarTicketBoard {...args} />
      </div>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarTicketBoard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Four lanes across a wide page; Plan hands a ticket to Commander. */
export const Lanes: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Plan HAL-219" }));
    await expect(args.onPlan).toHaveBeenCalled();
  },
};

/** A ticket that is already a task offers Open task instead of Plan. */
export const AlreadyATask: Story = {
  args: {
    tickets: storyTickets.map((t, i) =>
      i === 0
        ? {
            ...t,
            task: { key: t.key, title: t.title } as NonNullable<typeof t.task>,
          }
        : t,
    ),
  },
};
