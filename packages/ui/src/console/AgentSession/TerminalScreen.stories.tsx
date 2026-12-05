import { sampleTerminalScreen } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { TerminalScreen } from "./TerminalScreen";

const meta = {
  title: "Components/Console/Agent Session/Terminal Screen",
  tags: ["autodocs"],
  component: TerminalScreen,
  args: {
    agentName: "Field Laptop",
    text: Array.from({ length: 3 }, () => sampleTerminalScreen).join("\n"),
  },
  render: (args) => (
    <ConsoleComponentFrame width={720}>
      <div style={{ height: 420, display: "flex", flexDirection: "column" }}>
        <TerminalScreen {...args} />
      </div>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof TerminalScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A long screen, scrolled to its last line. */
export const AtItsEnd: Story = {
  name: "At Its End",
  play: async ({ canvasElement }) => {
    const screen = within(canvasElement).getByRole("region", {
      name: "Terminal screen of Field Laptop",
    });
    await waitFor(() =>
      expect(
        screen.scrollHeight - screen.scrollTop - screen.clientHeight,
      ).toBeLessThanOrEqual(1),
    );
  },
};

/** Before the first read. */
export const NotReadYet: Story = {
  name: "Not Read Yet",
  args: { text: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("No screen read yet."),
    ).toBeVisible();
  },
};
