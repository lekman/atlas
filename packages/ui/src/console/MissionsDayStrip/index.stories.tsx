import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { STORY_NOW } from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  storyClientName,
  storyEvening,
  storyMorning,
  storyStates,
} from "../stories/radar-day";
import { MissionsDayStrip } from ".";

const live = {
  done: [
    {
      ref: "db:31",
      title: "Cut the depots over to the new scanner API",
      customer: "kestrel",
      doneOn: "2026-03-12",
      value: "high",
      pullRequests: ["kestrel/depots#41"],
    },
  ],
  xp: 3,
  pullRequests: 1,
  questions: 0,
};

const meta = {
  title: "Components/Console/Missions Day Strip",
  tags: ["autodocs"],
  component: MissionsDayStrip,
  args: {
    day: storyMorning,
    states: storyStates,
    statesAt: new Date("2026-03-12T10:42:00"),
    live,
    clientName: storyClientName,
  },
  render: (args) => (
    <ConsoleComponentFrame width={720}>
      <MissionsDayStrip {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsDayStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mid-morning: progress with the load sentence, the stand-up and the haul counting from the task log. */
export const DuringTheDay: Story = {
  name: "During the Day",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("region", { name: "Progress on the brief" }),
    ).toBeVisible();
    await expect(
      canvas.getByText("1 task closed · 3 XP · 1 pull request linked"),
    ).toBeVisible();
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

/** After the wrap, the haul shows what the wrap found. */
export const AfterTheWrap: Story = {
  name: "After the Wrap",
  args: { day: storyEvening },
};

/** Before the brief runs, the strip says so and the haul still counts. */
export const NoBrief: Story = {
  name: "No Brief",
  args: { day: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("The morning brief has not run today."),
    ).toBeVisible();
  },
};
