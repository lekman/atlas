// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn, userEvent, within } from "storybook/test";

import { stubCommander } from "./console/tests/stubs";
import { MondayTab } from "./MondayTab";
import {
  mondayExample,
  SidebarStory,
  trackerConfig,
} from "./stories/SidebarStory";

const commander = stubCommander();

const refusing = stubCommander(
  {},
  {
    planTracker: async () => {
      throw Object.assign(new Error("not sent"), {
        code: "server_unavailable",
      });
    },
  },
);

const meta = {
  title: "Sidebar/App/Monday Tab",
  component: MondayTab,
  tags: ["autodocs"],
  render: (_args, { globals }) => (
    <SidebarStory config={trackerConfig} night={globals.lighting === "night"}>
      {(s) => (
        <MondayTab
          s={{
            ...s,
            commander,
            monday: { ...s.monday, data: mondayExample },
          }}
          tracker={trackerConfig.trackers[0]!}
        />
      )}
    </SidebarStory>
  ),
} satisfies Meta;

export default meta;
// The stories render from the sidebar's state, so they take no args.
type Story = StoryObj;

/**
 * KF-12 has a task in the worklist and goes to it; KF-301 has none, and
 * is planned with Commander.
 */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("button", {
        name: "Open the task for KF-12 in the worklist",
      }),
    ).toBeInTheDocument();
    // Only what this play sent counts, so a replay cannot pass on an earlier run.
    const before = commander.sent.length;
    await userEvent.click(
      canvas.getByRole("button", { name: "Plan KF-301 with Commander" }),
    );
    await expect(commander.sent.slice(before)).toEqual(["plan monday:KF-301"]);
  },
};

/** A plan request that fails outside Commander's own error line is logged by its code. */
export const PlanFails: Story = {
  name: "Plan Fails",
  render: (_args, { globals }) => (
    <SidebarStory config={trackerConfig} night={globals.lighting === "night"}>
      {(s) => (
        <MondayTab
          s={{
            ...s,
            commander: refusing,
            monday: { ...s.monday, data: mondayExample },
          }}
          tracker={trackerConfig.trackers[0]!}
        />
      )}
    </SidebarStory>
  ),
  play: async ({ canvasElement }) => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Plan KF-301 with Commander" }),
    );
    await expect(warn).toHaveBeenCalledWith(
      "commander: the plan request was not sent",
      "server_unavailable",
    );
    warn.mockRestore();
  },
};
