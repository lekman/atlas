import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import {
  deskAgent,
  fieldAgent,
  STORY_NOW,
  systemName,
} from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentFacts } from ".";

const meta = {
  title: "Components/Console/Agent Facts",
  tags: ["autodocs"],
  component: AgentFacts,
  args: { agent: fieldAgent, systemName, now: STORY_NOW },
  render: (args) => (
    <ConsoleComponentFrame width={360}>
      <AgentFacts {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AgentFacts>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An agent in a Herdr terminal: its own facts, then the terminal's chip, space, folder and turns. */
export const InHerdr: Story = {
  name: "In Herdr",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Herdr server · t8 · Done")).toBeVisible();
    await expect(canvas.getByText("/work/depot")).toBeVisible();
    await expect(canvas.getByText("76k of 200k")).toBeVisible();
  },
};

/** An agent outside Herdr: its machine, and no terminal. */
export const OutsideHerdr: Story = {
  name: "Outside Herdr",
  args: { agent: deskAgent },
};
