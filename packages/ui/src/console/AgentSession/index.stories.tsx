import { sampleTerminalAddress, sampleTerminalScreen } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentSession } from ".";

const meta = {
  title: "Components/Console/Agent Session",
  tags: ["autodocs"],
  component: AgentSession,
  args: {
    agentName: "Field Laptop",
    address: sampleTerminalAddress,
    screen: { text: sampleTerminalScreen, state: "live" },
    onSend: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={720}>
      <AgentSession {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AgentSession>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The live screen, scrolled to its prompt; a line sent goes out once, and the line clears. */
export const Live: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("region", { name: "Terminal screen of Field Laptop" }),
    ).toHaveTextContent("Shall I move the depot alerts next?");
    const line = canvas.getByRole("textbox", {
      name: "A line for Field Laptop",
    });
    await userEvent.type(line, "Yes, the depot next");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith("Yes, the depot next");
    await expect(line).toHaveValue("");
  },
};

/** Before the first read answered. */
export const Waiting: Story = {
  args: { screen: { text: null, state: "waiting" } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent(
      "Reading the screen…",
    );
  },
};

/** The host could not read the terminal: a quiet line with the reason, and the last screen kept. */
export const NotReachable: Story = {
  name: "Not Reachable",
  args: {
    screen: {
      text: sampleTerminalScreen,
      state: "unreachable",
      reason: "Herdr isn't installed on this computer.",
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Terminal not reachable")).toBeVisible();
    await expect(
      canvas.getByText(/Herdr isn't installed on this computer/),
    ).toBeVisible();
  },
};

/** A line on its way: Send waits; an empty line sends nothing. */
export const Sending: Story = {
  args: { pending: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).not.toHaveBeenCalled();
  },
};

/** The last line was refused, as when the agent was still working. */
export const Refused: Story = {
  args: {
    result: {
      tone: "bad",
      text: "Not sent: server/t8 is working; a message goes only to an agent whose turn is over.",
    },
  },
};
