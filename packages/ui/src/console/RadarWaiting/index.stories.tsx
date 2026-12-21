import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { STORY_NOW, storyClientName } from "../stories/radar-day";
import { RadarWaiting } from ".";

const meta = {
  title: "Components/Radar Redesign/Waiting",
  tags: ["autodocs"],
  component: RadarWaiting,
  args: {
    asks: [
      {
        id: "invites",
        title: "Send the depot invites",
        client: "kestrel",
        since: new Date(STORY_NOW.getTime() - 2 * 3600000).toISOString(),
      },
      {
        id: "sign-off",
        title: "Sign off the cut-over risk",
        client: "halcyon",
      },
    ],
    clientName: storyClientName,
    now: STORY_NOW,
    onDone: fn(),
    onOpen: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <RadarWaiting {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarWaiting>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two asks raised after the brief, each with Done and Open; Done reports the task. */
export const TwoAsks: Story = {
  name: "Two Asks",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Done: Send the depot invites" }),
    );
    await expect(args.onDone).toHaveBeenCalledWith("invites");
    await userEvent.click(
      canvas.getByRole("button", { name: "Open Sign off the cut-over risk" }),
    );
    await expect(args.onOpen).toHaveBeenCalledWith("sign-off");
    const heading = canvas.getByRole("heading", { name: /^Waiting on you/ });
    await expect(
      heading.querySelector(".console-heading-count"),
    ).toHaveTextContent(/^2 waiting$/);
  },
};

/** An ask being marked done: every Done waits, so another press sends nothing. */
export const Completing: Story = {
  args: { completing: "invites" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Done: Send the depot invites" }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Done: Sign off the cut-over risk" }),
    );
    await expect(args.onDone).not.toHaveBeenCalled();
  },
};

/** Nothing waits: the card is left out. */
export const NothingWaits: Story = {
  name: "Nothing Waits",
  args: { asks: [] },
};
