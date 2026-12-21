import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { exampleClients } from "../../sidebar/stories/examples";
import {
  STORY_TODAY,
  STORY_TOMORROW,
  worklistItems,
} from "../../sidebar/stories/worklist";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyMorning } from "../stories/radar-day";
import { MissionsList } from ".";

/** Today's order as an invented brief set it: three tasks of the worklist, one done since. */
const morning = storyMorning.brief;
const brief = morning
  ? {
      ...morning,
      planned: [
        { id: "2", why: "Due at the depot leads' meeting" },
        { id: "1", why: "Q1 and already under way" },
        { id: "4", why: "Quick to clear" },
      ].flatMap((place, i) => {
        const task = morning.planned[i];
        return task
          ? [{ ...task, ...place, position: i + 1, moveTo: null }]
          : [];
      }),
    }
  : null;
const states = { "1": "doing", "2": "todo", "4": "done" };

/** The consent question waits on the reader, and is a task on the list. */
const waiting = worklistItems.filter((t) => t.ref === "db:5");

const meta = {
  title: "Components/Console/Missions List/Saved Filters",
  tags: ["autodocs"],
  component: MissionsList,
  args: {
    items: worklistItems,
    today: STORY_TODAY,
    tomorrow: STORY_TOMORROW,
    range: "today",
    view: "list",
    scope: null,
    saved: "order",
    brief,
    states,
    waiting,
    systemName: (key: string) =>
      exampleClients.find((client) => client.key === key)?.name ?? key,
    onRangeChange: fn(),
    onViewChange: fn(),
    onScope: fn(),
    onTriage: fn(),
    onSelect: fn(),
    onQuery: fn(),
    onFilter: fn(),
    onFold: fn(),
    onSaved: fn(),
    onDoneAsk: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <MissionsList {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Today's order keeps the brief's order, with each place, its standing and the reason; Range is gone. */
export const TodaysOrder: Story = {
  name: "Today's Order",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rows = canvas.getAllByRole("listitem");
    await expect(rows[0]).toHaveTextContent("Confirm the release notes");
    await expect(rows[0]).toHaveTextContent("1. · To do · Due at the depot");
    await expect(rows[1]).toHaveTextContent("Cut the depots over");
    await expect(canvas.queryByRole("group", { name: "Range" })).toBeNull();
  },
};

/** The filter works in today's order too: done tasks show only when asked. */
export const TodaysOrderWithDone: Story = {
  name: "Today's Order With Done",
  args: { filter: { done: true, waiting: false } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("Archive last year's delivery notes"),
    ).toBeVisible();
  },
};

/** Before the morning brief runs, today's order says so. */
export const NoBrief: Story = {
  name: "No Brief",
  args: { brief: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("The morning brief has not run today."),
    ).toBeVisible();
  },
};

/** Waiting on me lists the asks that are tasks, each with Done. */
export const WaitingOnMe: Story = {
  name: "Waiting on Me",
  args: { saved: "waiting" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Done: Answer the consent screen question",
      }),
    );
    await expect(args.onDoneAsk).toHaveBeenCalledWith(waiting[0]);
  },
};

/** With nothing waiting, the view says so. */
export const NothingWaiting: Story = {
  name: "Nothing Waiting",
  args: { saved: "waiting", waiting: [] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Nothing waits on you."),
    ).toBeVisible();
  },
};

/** The search works across a saved filter: a word that is not there hides every ask. */
export const SearchAcross: Story = {
  name: "Search Across",
  args: { saved: "waiting", query: "scanner" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("No task matches."),
    ).toBeVisible();
  },
};

/** All open shows the range switch, and a pick reports the saved filter. */
export const AllOpen: Story = {
  name: "All Open",
  args: { saved: "open" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("group", { name: "Range" })).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Waiting on me" }),
    );
    await expect(args.onSaved).toHaveBeenCalledWith("waiting");
  },
};
