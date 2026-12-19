// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { STORY_NOW } from "../../sidebar/stories/examples";
import { OPERATOR, waitingItems } from "../../sidebar/stories/waiting";
import type { WaitingItem } from "../../sidebar/waiting/model";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { BeamAsks } from "./beam-asks";
import { BeamGroup } from "./BeamGroup";

const meta = {
  title: "Components/Console/Beam/Group",
  tags: ["autodocs"],
  component: BeamGroup,
  args: {
    name: "Other",
    rows: waitingItems.map((item) => ({ item, client: null })),
    operator: OPERATOR,
    selectedKey: null,
    onSelect: fn(),
    answered: (_item: WaitingItem): string | null => null,
    now: STORY_NOW,
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <BeamGroup {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof BeamGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each ask with who asks, how long it waits and its task. */
export const Asks: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("The task's owner")).toBeVisible();
    await userEvent.click(canvas.getByText(/Confirm the release notes/));
    await expect(args.onSelect).toHaveBeenCalledWith(waitingItems[1]);
  },
};

/** The open ask is marked, and an answered one says what happened. */
export const Selected: Story = {
  args: {
    selectedKey: BeamAsks.key(waitingItems[0]!),
    answered: (item) => (item.kind === "commander" ? "Sent" : null),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { current: true }),
    ).toHaveTextContent(/cut-over window/);
    await expect(canvas.getByText("Sent")).toBeVisible();
  },
};

/**
 * An ask that is a task has Done on its row, so an ask the reader already
 * did closes without opening it. Other asks have none.
 */
export const DoneOnTasks: Story = {
  name: "Done on Tasks",
  args: {
    onDone: fn(),
    canDone: (item: WaitingItem) => item.kind === "task",
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const done = canvas.getAllByRole("button", { name: /^Done: / });
    await expect(done).toHaveLength(
      waitingItems.filter((i) => i.kind === "task").length,
    );
    await userEvent.click(done[0]!);
    await expect(args.onDone).toHaveBeenCalledWith(waitingItems[0]);
  },
};

/** An ask being marked done: every Done waits, so another press sends nothing. */
export const Completing: Story = {
  args: {
    onDone: fn(),
    canDone: (item: WaitingItem) => item.kind !== "herdr",
    completing: BeamAsks.key(waitingItems[0]!),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    for (const done of canvas.getAllByRole("button", { name: /^Done: / }))
      await userEvent.click(done);
    await expect(args.onDone).not.toHaveBeenCalled();
  },
};
