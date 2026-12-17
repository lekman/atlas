import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import {
  type ConnectorChoice,
  ConnectorSettings,
  type ConnectorSettingsProps,
} from ".";

const monday: ConnectorChoice = {
  id: "monday",
  name: "monday.com",
  fields: [{ name: "token", label: "API token", secret: true }],
  connected: false,
};
const jira: ConnectorChoice = {
  id: "jira",
  name: "Jira",
  fields: [
    {
      name: "site",
      label: "Site, as https://example.atlassian.net",
      secret: false,
    },
    { name: "email", label: "Account email", secret: false },
    { name: "token", label: "API token", secret: true },
  ],
  connected: true,
};

/** Holds which services are connected, as the server does. */
function Held({
  connectors,
  onConnect,
  onCancel,
  onDisconnect,
}: ConnectorSettingsProps) {
  const [held, setHeld] = useState(connectors);
  const mark = (id: string, connected: boolean) =>
    setHeld((now) => now.map((c) => (c.id === id ? { ...c, connected } : c)));
  return (
    <ConnectorSettings
      connectors={held}
      onCancel={onCancel}
      onConnect={async (id, values) => {
        const account = await onConnect(id, values);
        mark(id, true);
        return account;
      }}
      onDisconnect={async (id) => {
        await onDisconnect(id);
        mark(id, false);
      }}
    />
  );
}

const meta = {
  title: "Components/Console/Connector Settings",
  tags: ["autodocs"],
  component: ConnectorSettings,
  args: {
    connectors: [monday, jira],
    onConnect: fn(async () => "Robin"),
    onCancel: fn(async () => undefined),
    onDisconnect: fn(async () => undefined),
  },
  render: (args) => (
    <ConsoleComponentFrame width={480}>
      <Held {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof ConnectorSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A token is typed into a password box; once it works the box is gone and the account is named. */
export const Connecting: Story = {
  play: async ({ canvas, args }) => {
    const form = within(canvas.getByRole("form", { name: "monday.com" }));
    const token = form.getByLabelText("API token");
    await expect(token).toHaveAttribute("type", "password");
    await userEvent.type(token, "an invented token");
    await userEvent.click(form.getByRole("button", { name: "Connect" }));
    await expect(args.onConnect).toHaveBeenCalledWith("monday", {
      token: "an invented token",
    });
    await expect(
      await form.findByText("Signed in as Robin"),
    ).toBeInTheDocument();
    await expect(form.queryByLabelText("API token")).toBeNull();
    await expect(form.getByText("Connected")).toBeInTheDocument();
  },
};

/** A token the service refuses: the reason shows, and what was typed stays to be corrected. */
export const Refused: Story = {
  args: {
    onConnect: fn(async () => {
      throw new Error(
        "monday.com refused the sign-in. Connect it again in Settings.",
      );
    }),
  },
  play: async ({ canvas }) => {
    const form = within(canvas.getByRole("form", { name: "monday.com" }));
    await userEvent.type(form.getByLabelText("API token"), "wrong");
    await userEvent.click(form.getByRole("button", { name: "Connect" }));
    await expect(await form.findByRole("alert")).toHaveTextContent(
      "monday.com refused the sign-in",
    );
    await expect(form.getByLabelText("API token")).toHaveValue("wrong");
  },
};

/** A connected service shows no boxes until its sign-in is replaced, and can be disconnected. */
export const Connected: Story = {
  play: async ({ canvas, args }) => {
    const form = within(canvas.getByRole("form", { name: "Jira" }));
    await expect(form.queryByLabelText("Account email")).toBeNull();
    await userEvent.click(
      form.getByRole("button", { name: "Replace sign-in" }),
    );
    await expect(form.getByLabelText("Account email")).toBeVisible();
    await userEvent.click(form.getByRole("button", { name: "Cancel" }));
    await userEvent.click(form.getByRole("button", { name: "Disconnect" }));
    await expect(args.onDisconnect).toHaveBeenCalledWith("jira");
    await expect(await form.findByText("Not connected")).toBeInTheDocument();
  },
};

/** A list that could not be read says so, and can be read again. */
export const NotRead: Story = {
  args: { connectors: [], failed: true, onRetry: fn() },
  render: (args) => (
    <ConsoleComponentFrame width={402}>
      <ConnectorSettings {...args} />
    </ConsoleComponentFrame>
  ),
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole("alert")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(args.onRetry).toHaveBeenCalled();
  },
};
