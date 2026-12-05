import { sampleTerminalAddress } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { SessionState } from "./SessionState";

const meta = {
  title: "Components/Console/Session State",
  tags: ["autodocs"],
  component: SessionState,
  args: { address: sampleTerminalAddress, state: "live" },
  render: (args) => (
    <ConsoleComponentFrame>
      <SessionState {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof SessionState>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The screen reads on time: the address and Live with its dot. */
export const Live: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(sampleTerminalAddress)).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent("Live");
  },
};

/** Before the first read answered. */
export const Waiting: Story = { args: { state: "waiting" } };

/** The last read failed. */
export const NotReachable: Story = {
  name: "Not Reachable",
  args: { state: "unreachable" },
};
