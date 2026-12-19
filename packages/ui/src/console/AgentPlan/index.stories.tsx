// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { worklistItems } from "../../sidebar/stories/worklist";
import { deskAgent, fieldAgent } from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentPlan } from ".";

const meta = {
  title: "Components/Console/Agent Plan",
  tags: ["autodocs"],
  component: AgentPlan,
  args: {
    agent: fieldAgent,
    taskFor: (ref: string) => worklistItems.find((t) => t.ref === ref) ?? null,
    onOpenTask: fn(),
    taskActions: () => [{ label: "Copy reference" }, { label: "Done" }],
  },
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <AgentPlan {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AgentPlan>;

export default meta;
type Story = StoryObj<typeof meta>;

/** What it is doing, its holding pattern's To do list, and its two tasks; a task opens in Missions. */
export const Holding: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Holding pattern · To do")).toBeVisible();
    const [task] = canvas.getAllByRole("button", {
      name: /Cut the depots over/,
    });
    await userEvent.click(task!);
    await expect(args.onOpenTask).toHaveBeenCalledWith("db:1");
  },
};

/** An agent with no task named and nothing to hand over. */
export const Empty: Story = {
  args: { agent: deskAgent },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("No task on the worklist names it."),
    ).toBeVisible();
  },
};
