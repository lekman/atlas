import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { SidebarStory } from "./stories/SidebarStory";
import { WorklistTab } from "./WorklistTab";

const meta = {
  title: "Sidebar/App/Worklist Tab",
  component: WorklistTab,
  tags: ["autodocs"],
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <WorklistTab s={s} />}
    </SidebarStory>
  ),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** Today's tasks by client, the asks above them, and a menu on each task and the list. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("Draft the lab rota"),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Actions for the worklist" }),
    ).toBeInTheDocument();
  },
};
