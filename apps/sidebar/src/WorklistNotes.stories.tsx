import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { stubCommander } from "./console/tests/stubs";
import { SidebarStory } from "./stories/SidebarStory";
import { WorklistNotes } from "./WorklistNotes";

const meta = {
  title: "Sidebar/App/Worklist Notes",
  component: WorklistNotes,
  tags: ["autodocs"],
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <WorklistNotes s={s} />}
    </SidebarStory>
  ),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/** The asks waiting on the operator, each with copy, dismiss and open. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(/Which day suits the Kestrel depot review/),
    ).toBeInTheDocument();
  },
};

const refused = stubCommander(
  {},
  { error: "Commander did not answer; the request was not sent." },
);

/** A Commander request that failed shows under the asks until it is closed. */
export const CommanderError: Story = {
  name: "Commander Error",
  render: (_args, { globals }) => (
    <SidebarStory night={globals.lighting === "night"}>
      {(s) => <WorklistNotes s={{ ...s, commander: refused }} />}
    </SidebarStory>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText(/Commander did not answer/),
    ).toBeInTheDocument();
  },
};
