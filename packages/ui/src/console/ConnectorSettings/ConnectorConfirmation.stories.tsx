import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { ConnectorConfirmation } from "./ConnectorConfirmation";

const meta = {
  title: "Components/Console/Connector Confirmation",
  tags: ["autodocs"],
  component: ConnectorConfirmation,
  args: {
    name: "Microsoft 365",
    step: { code: "HALC7YON", url: "https://login.example/device" },
    onCancel: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={402}>
      <ConnectorConfirmation {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof ConnectorConfirmation>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The code and the link to the service's page, which opens beside the console. */
export const Waiting: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText("HALC7YON")).toBeVisible();
    const link = canvas.getByRole("link", { name: "Open sign-in page" });
    await expect(link).toHaveAttribute("href", "https://login.example/device");
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(args.onCancel).toHaveBeenCalled();
  },
};

/** Giving up failed: the reason shows, and the code and the button stay. */
export const NotCancelled: Story = {
  args: { error: "The Atlas server answered with status 500" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("status 500");
    await expect(canvas.getByRole("button", { name: "Cancel" })).toBeEnabled();
  },
};
