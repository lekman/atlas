import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyClientName, storyEvening } from "../stories/radar-day";
import { WrapDetails } from "./WrapDetails";

const wrap = storyEvening.wrap;
if (!wrap) throw new Error("The story's evening has a wrap.");

const meta = {
  title: "Components/Radar Redesign/Wrap Details",
  tags: ["autodocs"],
  component: WrapDetails,
  args: {
    wrap,
    work: wrap.done,
    clientName: storyClientName,
  },
  render: (args) => (
    <ConsoleComponentFrame width={480}>
      <WrapDetails {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof WrapDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The list the haul folds away after the wrap: the work, what moved, what is held, the promise and tomorrow. */
export const AfterTheWrap: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Tomorrow")).toBeVisible();
  },
};
