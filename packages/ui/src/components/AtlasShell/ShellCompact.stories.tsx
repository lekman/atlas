import { sampleDataset } from "@atlas/fixtures";
import { worlds } from "@atlas/worlds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import {
  storyLighting,
  storyWorld,
  WorldFrame,
} from "../../stories/WorldFrame";
import { ShellCompact } from "./ShellCompact";

const meta = {
  title: "Components/Atlas Shell Parts/Compact Pane",
  component: ShellCompact,
  tags: ["autodocs"],
  args: {
    dataset: sampleDataset,
    world: worlds.astronomer,
    entries: [],
    onSelect: fn(),
    onOpenFull: fn(),
  },
  render: (args, { globals }) => (
    <WorldFrame world={storyWorld(globals)} lighting={storyLighting(globals)}>
      <ShellCompact {...args} world={worlds[storyWorld(globals)]} />
    </WorldFrame>
  ),
} satisfies Meta<typeof ShellCompact>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * What the sidebar pane shows below the small map: what needs you, the log,
 * and the way into the full view, which reports a press.
 */
export const OnTheSampleDay: Story = {
  name: "On the Sample Day",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /open the full .* view/i }),
    );
    await expect(args.onOpenFull).toHaveBeenCalled();
  },
};
