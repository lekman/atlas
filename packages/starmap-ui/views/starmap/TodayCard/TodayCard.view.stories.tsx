import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { STORY_DAY, storyClientName } from "../../stories/storyDay";
import { StoryTheme } from "../../stories/StoryTheme";
import { TodayCard } from "./TodayCard.view";

const brief = STORY_DAY.brief!;

const meta = {
  title: "Star Map/Today Card",
  component: TodayCard,
  tags: ["autodocs"],
  args: { brief, states: {}, clientName: storyClientName, onSelect: fn() },
  decorators: [
    (Story) => (
      <StoryTheme height={460}>
        <div style={{ padding: 12, width: 280 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof TodayCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The morning's order under a full day's load; the last task moves to tomorrow. Picking a task asks for its planet. */
export const Morning: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await expect(canvas.getByText("Full")).toBeVisible();
    await expect(canvas.getByText(/15 of 14 ore/)).toBeVisible();
    await expect(canvas.getByText(/Moves to Tue 20 Oct/)).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: /Rehearse the tenant cut-over/ }),
    );
    await expect(args.onSelect).toHaveBeenCalledWith("cut-over");
  },
};

/** Later the same day: the task database says two tasks are done, and the card shows it before the next brief. */
export const DoneSinceTheBrief: Story = {
  args: { states: { "cut-over": "done", "tls-slice-two": "merged" } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText(/· Done$/)).toHaveLength(2);
  },
};

/** A day the log is too thin to judge, with nothing planned. */
export const NothingPlanned: Story = {
  args: {
    brief: {
      load: {
        verdict: "unknown",
        planned: 0,
        capacity: null,
        reason: "The day log is too thin to say what a usual day is.",
      },
      planned: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Load unknown")).toBeVisible();
    await expect(
      canvas.getByText("Nothing is planned for today."),
    ).toBeVisible();
  },
};

/** A task whose client has no system on the map is plain text, so picking it never seems to do nothing. */
export const ClientWithoutSystem: Story = {
  args: { canSelect: (clientId: string) => clientId !== "larchwood" },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: /Device KPIs/ }),
    ).toBeNull();
    await expect(
      canvas.getByText("Device KPIs into the warehouse"),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /Partner webhooks/ }),
    ).toBeVisible();
  },
};
