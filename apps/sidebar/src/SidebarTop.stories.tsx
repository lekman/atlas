import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { SidebarStory } from "./stories/SidebarStory";
import { SidebarTop } from "./SidebarTop";

const meta = {
  title: "Sidebar/App/Sidebar Top",
  component: SidebarTop,
  tags: ["autodocs"],
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <SidebarTop s={s} />}
    </SidebarStory>
  ),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** The header, then the next meeting from the worklist with its client and countdown. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(/Halcyon weekly sync/),
    ).toBeInTheDocument();
    await expect(canvas.getByText(/Halcyon Labs/)).toBeInTheDocument();
  },
};
