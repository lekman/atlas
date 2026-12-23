import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { STORY_NOW } from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyMorning, storyStates } from "../stories/radar-day";
import { MissionsDayStrip } from ".";

const meta = {
  title: "Components/Console/Missions Day Strip",
  tags: ["autodocs"],
  component: MissionsDayStrip,
  args: {
    day: storyMorning,
    states: storyStates,
    statesAt: new Date("2026-03-12T10:42:00"),
  },
  render: (args) => (
    <ConsoleComponentFrame width={390}>
      <MissionsDayStrip {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsDayStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mid-morning at phone width: progress with the load sentence, and the stand-up folded to its intention. */
export const DuringTheDay: Story = {
  name: "During the Day",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("region", { name: "Progress on the brief" }),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Expand" })).toBeVisible();
    await expect(canvas.queryByText(/Day's haul/)).toBeNull();
    await expect(
      canvas.getByText(storyMorning.brief?.load.reason ?? ""),
    ).toBeVisible();
  },
};

/** Narrowed to one client, the bar counts their tasks and the sentence about every client's load is left out. */
export const Scoped: Story = {
  args: { scoped: true },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByText(storyMorning.brief?.load.reason ?? ""),
    ).toBeNull();
  },
};

/** While the day report is read, the strip says so in place of the bar. */
export const ReadingTheDay: Story = {
  name: "Reading the Day",
  args: { day: null, dayNote: "Reading the day report…" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Reading the day report…"),
    ).toBeVisible();
  },
};

/** When a new read of the day fails, the kept brief still shows, with a note that says so. */
export const ReadFailedWithAKeptBrief: Story = {
  name: "Read Failed with a Kept Brief",
  args: {
    dayNote: "The day report could not be read. The host did not answer.",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "could not be read",
    );
    await expect(
      canvas.getByRole("region", { name: "Progress on the brief" }),
    ).toBeVisible();
  },
};

/** Before the stand-up is confirmed, its card offers to ask Commander for today's intention. */
export const IntentionNotSet: Story = {
  name: "Intention Not Set",
  args: {
    day: {
      ...storyMorning,
      standup: storyMorning.standup && {
        ...storyMorning.standup,
        confirmed: false,
      },
    },
    intention: { request: null, now: STORY_NOW, onAsk: fn() },
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: "Set today's intention",
      }),
    );
    await expect(args.intention?.onAsk).toHaveBeenCalled();
  },
};

/** Once the stand-up is confirmed, the button is gone. */
export const IntentionSet: Story = {
  name: "Intention Set",
  args: { intention: { request: null, now: STORY_NOW, onAsk: fn() } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByRole("button", {
        name: "Set today's intention",
      }),
    ).toBeNull();
  },
};

/** Before the brief runs, the strip says so and the stand-up still shows. */
export const NoBrief: Story = {
  name: "No Brief",
  args: { day: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("The morning brief has not run today."),
    ).toBeVisible();
  },
};
