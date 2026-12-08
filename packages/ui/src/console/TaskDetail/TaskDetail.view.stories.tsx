import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { detailsItem, detailsPage } from "../../sidebar/stories/details";
import { STORY_NOW } from "../../sidebar/stories/examples";
import { pullsDoc } from "../../sidebar/stories/pulls";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { TaskDetail } from ".";

const meta = {
  title: "Components/Console/Task Detail",
  tags: ["autodocs"],
  component: TaskDetail,
  args: {
    task: detailsItem,
    systemName: "Kestrel Freight",
    details: { state: "ready", page: detailsPage },
    pulls: pullsDoc,
    moves: ["tomorrow", "backlog"],
    now: STORY_NOW,
    onDone: fn(),
    onMove: fn(),
    onStatus: fn(),
    onExecute: fn(),
    onPlan: fn(),
    onCopyReference: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={900}>
      <TaskDetail {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof TaskDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A wide pane: actions at the top right, then the ticket, pull requests and the page. */
export const Wide: Story = {};

/**
 * The full page, as on a laptop: the details page alone in the body and
 * whole, with no Read more, and every fact and the pull requests in the
 * column on the right, as in an agent's view.
 */
export const FullPage: Story = {
  name: "Full Page",
  render: (args) => (
    <ConsoleComponentFrame width={1100} layout="wide">
      <div className="console-pane-detail">
        <TaskDetail {...args} />
      </div>
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByText("Test plan")).toBeVisible();
    await expect(page.queryByRole("button", { name: "Read more" })).toBeNull();
  },
};

/** A narrow pane, as on a phone: the actions wrap under the title, and Read more shows the rest of the page. */
export const Narrow: Story = {
  render: (args) => (
    <ConsoleComponentFrame width={402} layout="single">
      <TaskDetail {...args} />
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByText("Test plan")).not.toBeVisible();
    await userEvent.click(page.getByRole("button", { name: "Read more" }));
    await expect(page.getByText("Test plan")).toBeVisible();
  },
};

/** No page yet: Plan is offered, and the page section says so. */
export const NoPage: Story = {
  name: "No Page",
  args: {
    task: { ...detailsItem, details: undefined },
    details: { state: "none" },
    pulls: null,
  },
};

/** A Commander request still open: its line shows, and Status, Execute and Plan are off. */
export const RequestOpen: Story = {
  name: "Request Open",
  args: {
    request: "Commander asked the owner where this stands · 2 min ago",
    commanderBusy: "A Commander request for this item is still open",
  },
};

/** Each action reports the task; Move offers the other ranges. */
export const Actions: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const group = within(canvas.getByRole("group", { name: "Task actions" }));
    await userEvent.click(
      group.getByRole("button", { name: "Copy reference" }),
    );
    await expect(args.onCopyReference).toHaveBeenCalledWith(args.task);
    await userEvent.click(group.getByRole("button", { name: "Status" }));
    await expect(args.onStatus).toHaveBeenCalledWith(args.task);
    await userEvent.click(group.getByRole("button", { name: /^Move for/ }));
    await userEvent.click(canvas.getByRole("menuitem", { name: "Backlog" }));
    await expect(args.onMove).toHaveBeenCalledWith(args.task, "backlog");
  },
};
