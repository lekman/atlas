import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { QuadrantMenu } from "./QuadrantMenu";
import { SidebarStory, storyTask } from "./stories/SidebarStory";

const later = {
  ...storyTask,
  ref: "db:5",
  title: "Plan the depot handover",
  band: "future" as const,
  day: "2026-10-26",
};

const meta = {
  title: "Sidebar/App/Quadrant Menu",
  component: QuadrantMenu,
  tags: ["autodocs"],
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <QuadrantMenu s={s} q="Q1-do-now" rows={[storyTask, later]} />}
    </SidebarStory>
  ),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** Q1 in the backlog: plan its later task for today, or move today's to the backlog. */
export const DoNow: Story = {
  name: "Do Now",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for Q1" }),
    );
    await expect(
      canvas.getByRole("menuitem", { name: "Plan 1 for today" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("menuitem", {
        name: "Move 1 from today to the backlog",
      }),
    ).toBeInTheDocument();
  },
};

/** Ungraded tasks: Triage leads, to grade them by hand. */
export const Ungraded: Story = {
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <QuadrantMenu s={s} q="unsized" rows={[storyTask, later]} />}
    </SidebarStory>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for Ungraded" }),
    );
    await expect(
      canvas.getByRole("menuitem", { name: /^Triage 2/ }),
    ).toBeInTheDocument();
  },
};
