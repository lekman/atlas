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

/** A task with nothing waiting on it has no note under its title. */
export const PlainTask: Story = {
  name: "Plain Task",
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByText(/Waiting for an answer/),
    ).toBeNull();
  },
};

/** An ask that waits on the reader has Done, which reports the task. */
export const AnAsk: Story = {
  name: "An Ask",
  args: { asks: new Set([task.ref]) },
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
  args: { asks: new Set([task.ref]), completing: "db:9" },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: `Done: ${task.title}`,
      }),
    );
    await expect(args.onDoneAsk).not.toHaveBeenCalled();
  },
};

/** An agent's question waits on the task: its card says so. */
export const WaitingForAnAnswer: Story = {
  name: "Waiting for an Answer",
  args: { answering: [task.ref ?? "db:2"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Waiting for an answer/)).toBeVisible();
  },
};
