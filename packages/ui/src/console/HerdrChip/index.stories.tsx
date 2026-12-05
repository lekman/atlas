import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { holdingTerminal, questionTerminal } from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { HerdrChip, OrchestratorBadge } from ".";

const meta = {
  title: "Components/Console/Herdr Chip",
  tags: ["autodocs"],
  component: HerdrChip,
  args: { terminal: holdingTerminal },
  render: (args) => (
    <ConsoleComponentFrame>
      <HerdrChip {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof HerdrChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The machine and the terminal, as a row in the agents list shows it. */
export const Plain: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Herdr server · t8"),
    ).toBeVisible();
  },
};

/** With its own status, as when an agent runs in more than one terminal; blocked reads in the blocked hue. */
export const WithStatus: Story = {
  name: "With Status",
  args: { terminal: questionTerminal, showStatus: true },
};

/** The badge that marks the agent speaking for its group, in the neutral tone. */
export const Orchestrator: Story = {
  render: () => (
    <ConsoleComponentFrame>
      <OrchestratorBadge group="Kestrel Freight" />
    </ConsoleComponentFrame>
  ),
};
