import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { AgentDetailSection } from "./AgentDetailSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Agent Detail Section",
  tags: ["autodocs"],
  component: AgentDetailSection,
  args: { ...fromConsole, agent: undefined as never },
  argTypes: { ...consoleArgTypes, agent: { control: false } },
} satisfies Meta<typeof AgentDetailSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An agent outside Herdr: the messages it sent Atlas, with its open question. */
export const Messages: Story = {
  render: () => (
    <StoryConsole
      section="agents"
      open={(state) => state.agent.setSelected("ops-desk")}
    >
      {(state) =>
        state.agent.row ? (
          <AgentDetailSection state={state} agent={state.agent.row} />
        ) : (
          <p>Reading the agents…</p>
        )
      }
    </StoryConsole>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("Move the alerts tonight or tomorrow?"),
    ).toBeVisible();
  },
};

/** An agent in a Herdr terminal: its conversation, read from the terminal. */
export const Conversation: Story = {
  render: () => (
    <StoryConsole
      section="agents"
      open={(state) => state.agent.setSelected("field")}
    >
      {(state) =>
        state.agent.row ? (
          <AgentDetailSection state={state} agent={state.agent.row} />
        ) : (
          <p>Reading the agents…</p>
        )
      }
    </StoryConsole>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(/Both queues are ready/),
    ).toBeVisible();
  },
};
