import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { CallResult } from "./CallResult";

const meta = {
  title: "Components/Console/Agent Chat/Call Result",
  tags: ["autodocs"],
  component: CallResult,
  args: {
    output:
      'String to replace not found in file.\nString: queue = "depot-old"\nretries = 4',
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <CallResult {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof CallResult>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The error an edit returned, under Error in the monospace face. */
export const ErrorText: Story = {
  name: "Error",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Error")).toBeVisible();
    await expect(
      canvas.getByText(/^String to replace not found/),
    ).toBeVisible();
  },
};

/** A failed call whose error the host did not send says so. */
export const NoErrorText: Story = {
  name: "No Error Text",
  args: { output: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("No error text was read."),
    ).toBeVisible();
  },
};
