import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { detailsItem } from "../../sidebar/stories/details";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { DetailFacts } from "./DetailFacts.view";

const meta = {
  title: "Components/Console/Task Detail Parts/Facts",
  tags: ["autodocs"],
  component: DetailFacts,
  args: {
    task: { ...detailsItem, claimedBy: "kestrel-local" },
    systemName: "Kestrel Freight",
    statusWord: "Doing",
    ticket: {
      key: "KF-301",
      system: "jira",
      url: "https://example.com/KF-301",
      status: "In Progress",
    },
    agentName: "Kestrel Local",
    onDone: fn(),
    onOpenAgent: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={340}>
      <DetailFacts {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof DetailFacts>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every fact, as the right-hand column of a full page shows them; the agent opens in Agents. */
export const Column: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("In Progress")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Kestrel Local" }),
    );
    await expect(args.onOpenAgent).toHaveBeenCalled();
  },
};

/** A task with no ticket and no agent: those rows are left out. */
export const Plain: Story = {
  args: { task: detailsItem, ticket: null },
};
