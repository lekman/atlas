import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { detailsItem } from "../../sidebar/stories/details";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { DetailActions } from "./DetailActions.view";

const meta = {
  title: "Components/Console/Task Detail Parts/Actions",
  tags: ["autodocs"],
  component: DetailActions,
  args: {
    task: detailsItem,
    moves: ["tomorrow", "backlog"],
    onMove: fn(),
    onStatus: fn(),
    onExecute: fn(),
    onCopyReference: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <DetailActions {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof DetailActions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Execute reports the task. */
export const Ready: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Execute" }));
    await expect(args.onExecute).toHaveBeenCalledWith(args.task);
  },
};

/** While a Commander request is open, Status and Execute report nothing. */
export const Busy: Story = {
  args: { commanderBusy: "A Commander request for this item is still open" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Status" }));
    await expect(args.onStatus).not.toHaveBeenCalled();
  },
};
