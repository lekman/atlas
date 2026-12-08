import {
  SidebarFrame,
  type CommanderRequest,
  type WorkItem,
} from "@atlas/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { STORY_NOW } from "./console/stories/story-runtime";
import { stubActions, stubCommander } from "./console/tests/stubs";
import { TaskDetailActions } from "./TaskDetailActions";

const planned: WorkItem = {
  ref: "db:1",
  title: "Move the depot alerts to the new queue",
  customer: "kestrel",
  band: "today",
  day: "2026-10-19",
  details: "Kestrel/Depot alerts.md",
};

const unplanned: WorkItem = {
  ref: "db:3",
  title: "Draft the lab rota",
  customer: "halcyon",
  band: "today",
  day: "2026-10-19",
};

const statusAsked: Record<string, CommanderRequest> = {
  "db:1": {
    id: "r1",
    ref: "db:1",
    action: "status",
    state: "received",
    requestedAt: "2026-10-19T09:20:00Z",
    summary: "Ops Desk is on the second alert.",
  },
};

const meta = {
  title: "Sidebar/Details/Task Detail Actions",
  component: TaskDetailActions,
  tags: ["autodocs"],
  decorators: [
    (Story, { globals }) => (
      <div style={{ maxWidth: 420 }}>
        <SidebarFrame theme={globals.lighting === "night" ? "dark" : "light"}>
          <Story />
        </SidebarFrame>
      </div>
    ),
  ],
  args: {
    item: planned,
    now: STORY_NOW,
    commander: stubCommander(),
    actions: stubActions(),
  },
} satisfies Meta<typeof TaskDetailActions>;

export default meta;
type Story = StoryObj<typeof meta>;

const executed = stubCommander();

/** A task with a details page: Execute leads, and sends the task to its owner. */
export const Planned: Story = {
  args: { commander: executed },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^Execute: dispatch to the owner/ }),
    );
    await expect(executed.sent).toContain("execute db:1");
  },
};

const planning = stubCommander();

/** A task without a details page: Plan with Commander comes first. */
export const Unplanned: Story = {
  args: { item: unplanned, commander: planning },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^Plan with Commander/ }),
    );
    await expect(planning.sent).toContain("plan db:3");
  },
};

const finished = stubActions();

/** Done and the moves change the task through the task actions. */
export const MarkDone: Story = {
  name: "Mark Done",
  args: { actions: finished },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "Done" }),
    );
    await expect(finished.did).toContain("task_done db:1");
  },
};

/** Commander's last request for the task shows under the buttons. */
export const LastRequest: Story = {
  name: "Last Request",
  args: { commander: stubCommander(statusAsked) },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("group", { name: "Item actions" }),
    ).toBeVisible();
    await expect(canvasElement.querySelector(".dstatus")).not.toBeNull();
  },
};

/** A done task has no buttons, only its state. */
export const Done: Story = {
  args: { item: { ...planned, done: true } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("done")).toBeVisible();
  },
};
