import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { AgentsSection } from "./AgentsSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Agents Section",
  tags: ["autodocs"],
  component: AgentsSection,
  args: fromConsole,
  argTypes: consoleArgTypes,
  render: () => (
    <StoryConsole section="agents">
      {(state) => (
        <>
          <AgentsSection state={state} />
          <p>Open agent: {state.agent.row?.name ?? "none"}</p>
        </>
      )}
    </StoryConsole>
  ),
} satisfies Meta<typeof AgentsSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Atlas's agents by client, with a Herdr space no agent is named after in Herdr's own group. */
export const Agents: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Ops Desk")).toBeVisible();
    await expect(await canvas.findByText("Scratch")).toBeVisible();
  },
};

/** Picking an agent opens it in the console's state. */
export const OpenAgent: Story = {
  name: "Open an Agent",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByText("Ops Desk"));
    await expect(await canvas.findByText("Open agent: Ops Desk")).toBeVisible();
  },
};
