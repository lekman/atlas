import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { worklistItems } from "../../sidebar/stories/worklist";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MissionsTaskRow } from "./MissionsTaskRow";

const task = worklistItems[1] ?? {
  ref: "db:2",
  title: "Confirm the release notes with the depot leads",
  customer: "kestrel",
};

const meta = {
  title: "Components/Console/Missions List/Task Row",
  tags: ["autodocs"],
  component: MissionsTaskRow,
  args: {
    task,
    saved: "order",
    order: [{ id: "2", position: 1, why: "Due today", standing: "To do" }],
    asks: new Set(),
    selectedKey: null,
    actionsFor: () => [],
    actionsFooterFor: () => undefined,
    completing: null,
    onSelect: fn(),
    onDoneAsk: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <ul className="console-tasks">
        <MissionsTaskRow {...args} />
      </ul>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsTaskRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** In today's order the task's place, standing and the brief's reason sit under its title. */
export const InTheOrder: Story = {
  name: "In the Order",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("1. · To do · Due today"),
    ).toBeVisible();
  },
};

/** An ask that waits on the reader has Done, which reports the task. */
export const AnAsk: Story = {
  name: "An Ask",
  args: { saved: "waiting", asks: new Set([task.ref]) },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: `Done: ${task.title}`,
      }),
    );
    await expect(args.onDoneAsk).toHaveBeenCalledWith(task);
  },
};

/** While one Done runs, every Done waits. */
export const DoneRunning: Story = {
  name: "Done Running",
  args: { saved: "waiting", asks: new Set([task.ref]), completing: "db:9" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: `Done: ${task.title}`,
      }),
    );
    await expect(args.onDoneAsk).not.toHaveBeenCalled();
  },
};

/** An agent's question waits on the task: its card says so, beside its place in the order. */
export const WaitingForAnAnswer: Story = {
  name: "Waiting for an Answer",
  args: { answering: [task.ref ?? "db:2"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Waiting for an answer/)).toBeVisible();
  },
};
