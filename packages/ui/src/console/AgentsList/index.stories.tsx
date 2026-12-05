import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import type { AgentRecord } from "../agent-state";
import { HERDR_SYSTEM } from "../herdr";
import {
  deskAgent,
  fieldAgent,
  questionTerminal,
  STORY_NOW,
  systemName,
} from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentsList } from ".";

/** A Herdr space no agent is named after. */
const scratch: AgentRecord = {
  id: "herdr:scratch",
  name: "Scratch",
  clientId: null,
  customer: HERDR_SYSTEM,
  host: "laptop",
  status: "idle",
  note: "",
  herdr: [questionTerminal],
};

const meta = {
  title: "Components/Console/Agents List",
  tags: ["autodocs"],
  component: AgentsList,
  args: {
    agents: [deskAgent, fieldAgent, scratch],
    systemName,
    scope: null,
    selectedId: "field",
    onSelect: fn(),
    showOffline: false,
    onShowOffline: fn(),
    clientOrder: ["kestrel", HERDR_SYSTEM],
    onMessage: fn(),
    onNudge: fn(),
    now: STORY_NOW,
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <AgentsList {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AgentsList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Kestrel Freight's agents, then a Herdr space no agent is named after; the open one is marked. */
export const BySystem: Story = {
  name: "By System",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^Ops Desk/ }));
    await expect(args.onSelect).toHaveBeenCalledWith(deskAgent);
  },
};

/** Before the host answered. */
export const Reading: Story = { args: { agents: null } };

/** Nothing to show once idle agents are hidden. */
export const NoneActive: Story = {
  name: "None Active",
  args: { agents: [{ ...scratch, herdr: [] }], hideIdle: true },
};
