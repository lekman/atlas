import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { ConnectorForm } from "./ConnectorForm";

const meta = {
  title: "Components/Console/Connector Form",
  tags: ["autodocs"],
  component: ConnectorForm,
  args: {
    connector: {
      id: "monday",
      name: "monday.com",
      fields: [{ name: "token", label: "API token", secret: true }],
      connected: false,
    },
    onConnect: fn(async () => "Robin"),
    onCancel: fn(async () => undefined),
    onDisconnect: fn(async () => undefined),
  },
  render: (args) => (
    <ConsoleComponentFrame width={402}>
      <ConnectorForm {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof ConnectorForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** While the server tries the token, the button says so and cannot be pressed twice. */
export const SigningIn: Story = {
  args: { onConnect: fn(() => new Promise<string>(() => undefined)) },
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByLabelText("API token"), "invented");
    await userEvent.click(canvas.getByRole("button", { name: "Connect" }));
    await expect(
      canvas.getByRole("button", { name: "Signing in…" }),
    ).toBeDisabled();
  },
};

/** An empty box is not sent. */
export const Empty: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Connect" }));
    await expect(args.onConnect).not.toHaveBeenCalled();
  },
};

/** A sign-in that ran out on the service's own page says why, with the boxes ready for another try. */
export const RanOut: Story = {
  args: {
    connector: {
      id: "microsoft-365",
      name: "Microsoft 365",
      fields: [{ name: "tenant", label: "Tenant ID", secret: false }],
      connected: false,
      failure: "the code ran out, start again",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("ran out");
    await expect(canvas.getByRole("button", { name: "Connect" })).toBeEnabled();
  },
};
