import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { KeptConnector } from "./KeptConnector";

const meta = {
  title: "Components/Console/Kept Connector",
  tags: ["autodocs"],
  component: KeptConnector,
  args: {
    name: "Jira",
    connected: false,
    keptIn: `1Password, vault Agents, item "Atlassian", field api_key; the site and email in ~/Library/Application Support/Atlas/jira-account.json`,
  },
  render: (args) => (
    <ConsoleComponentFrame width={402}>
      <KeptConnector {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof KeptConnector>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A key kept in 1Password that is not there yet: no boxes and no button, only where to put it. */
export const NotThere: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Not connected")).toBeVisible();
    await expect(canvas.getByText(/Put the key in 1Password/)).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};

/** A key that Atlas reads from 1Password is changed there, so Settings offers no button. */
export const Connected: Story = {
  args: { connected: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Connected")).toBeVisible();
    await expect(canvas.getByText(/Change it there/)).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};
