import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import {
  deskAgent,
  fieldAgent,
  STORY_NOW,
  systemName,
} from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentGroup } from "./AgentGroup";

const meta = {
  title: "Components/Console/Agent Group",
  tags: ["autodocs"],
  component: AgentGroup,
  args: {
    system: "kestrel",
    agents: [deskAgent, fieldAgent],
    systemName,
    scope: null,
    selectedId: null,
    onSelect: fn(),
    onFold: fn(),
    onMessage: fn(),
    onNudge: fn(),
    now: STORY_NOW,
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <AgentGroup {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AgentGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A system's agents under a heading; the heading folds the group. */
export const Open: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /Kestrel Freight/ }),
    );
    await expect(args.onFold).toHaveBeenCalledWith(new Set(["kestrel"]));
  },
};

/** Folded: only the heading and the count show. */
export const Folded: Story = { args: { folded: new Set(["kestrel"]) } };
