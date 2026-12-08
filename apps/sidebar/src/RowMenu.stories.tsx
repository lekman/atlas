import type { CommanderRequest } from "@atlas/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { stubCommander } from "./console/tests/stubs";
import { RowMenu } from "./RowMenu";
import { SidebarStory, storyTask } from "./stories/SidebarStory";

const commander = stubCommander();

const meta = {
  title: "Sidebar/App/Row Menu",
  component: RowMenu,
  tags: ["autodocs"],
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <RowMenu s={{ ...s, commander }} t={storyTask} />}
    </SidebarStory>
  ),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** A task's menu: copy, done, the other bands, then Commander's status and execute. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /actions for/i }));
    await expect(
      canvas.getByRole("menuitem", { name: "Move to Tomorrow" }),
    ).toBeInTheDocument();
    // Only what this play sent counts, so a replay cannot pass on an earlier run.
    const before = commander.sent.length;
    await userEvent.click(canvas.getByRole("menuitem", { name: "Status" }));
    await expect(commander.sent.slice(before)).toEqual(["status db:1"]);
  },
};

const statusAsked: CommanderRequest = {
  id: "r1",
  ref: "db:1",
  action: "status",
  state: "received",
  requestedAt: "2026-10-19T09:20:00Z",
};

const pending = stubCommander({}, { open: () => statusAsked });

/** A Commander request for the task is open: status and execute wait for it. */
export const RequestOpen: Story = {
  name: "Request Open",
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <RowMenu s={{ ...s, commander: pending }} t={storyTask} />}
    </SidebarStory>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /actions for/i }));
    await expect(canvas.getByText(/still open/)).toBeInTheDocument();
  },
};
