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

/** Three lanes across a wide page with Done folded to a count; Plan hands a ticket to Commander. */
export const Lanes: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Plan HAL-219" }));
    await expect(args.onPlan).toHaveBeenCalled();
    await expect(
      canvas.queryByText("Rate limits per partner"),
    ).not.toBeVisible();
    await userEvent.click(canvas.getByText(/^Done/, { selector: "summary" }));
    await expect(canvas.getByText("Rate limits per partner")).toBeVisible();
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

/** While Commander plans a ticket, its card says so in place of Plan. */
export const BeingPlanned: Story = {
  args: {
    planning: (t) =>
      t.key === "HAL-219" ? "Commander is planning this" : null,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Commander is planning this")).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Plan HAL-219" }),
    ).toBeNull();
  },
};
