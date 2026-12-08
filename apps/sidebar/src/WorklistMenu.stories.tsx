import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { SidebarStory, storyTask } from "./stories/SidebarStory";
import { WorklistMenu } from "./WorklistMenu";

const done = {
  ...storyTask,
  ref: "db:6",
  title: "Send the depot report",
  done: true,
};

const meta = {
  title: "Sidebar/App/Worklist Menu",
  component: WorklistMenu,
  tags: ["autodocs"],
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <WorklistMenu s={s} items={[storyTask, done]} />}
    </SidebarStory>
  ),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** Show done and approved tasks, fold to clients, trim today and triage. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for the worklist" }),
    );
    await expect(
      canvas.getByRole("menuitem", { name: "Show done (1)" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("menuitem", { name: /^Trim today to one day/ }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("menuitem", { name: /^Triage 0 ungraded/ }),
    ).toBeInTheDocument();
  },
};
