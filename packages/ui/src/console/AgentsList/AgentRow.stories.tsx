import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import {
  deskAgent,
  fieldAgent,
  questionTerminal,
  STORY_NOW,
} from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentRow } from "./AgentRow";

const meta = {
  title: "Components/Console/Agent Row",
  tags: ["autodocs"],
  component: AgentRow,
  args: {
    agent: fieldAgent,
    selected: false,
    busy: false,
    onSelect: fn(),
    onMessage: fn(),
    onNudge: fn(),
    now: STORY_NOW,
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <ul className="console-tasks">
        <AgentRow {...args} />
      </ul>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AgentRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An agent in a Herdr terminal whose last message hands the reader two things. */
export const Holding: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^Field Laptop/ }),
    );
    await expect(args.onSelect).toHaveBeenCalled();
  },
};

/** An agent outside Herdr shows its machine; as its group's orchestrator it carries the badge. */
export const Orchestrator: Story = {
  args: { agent: deskAgent, leads: "Kestrel Freight", selected: true },
};

/** Paused on a question, which the row shows in the blocked hue. */
export const Question: Story = {
  args: { agent: { ...fieldAgent, herdr: [questionTerminal] } },
};
