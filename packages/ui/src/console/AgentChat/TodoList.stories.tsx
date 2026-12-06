import { sampleTodoCalls } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { TodoCalls } from "../todo-calls";
import { TodoList } from "./TodoList";

/** The sample lists, oldest first. */
const lists = sampleTodoCalls
  .filter((s) => s.role === "tool")
  .map((s) => TodoCalls.read(s.input) ?? []);

const meta = {
  title: "Components/Console/Agent Chat/Todo List",
  tags: ["autodocs"],
  component: TodoList,
  args: {
    todos: lists[2] ?? [],
    latest: true,
    cut: false,
    output: "Todos have been modified successfully.",
    running: false,
    failed: false,
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <TodoList {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof TodoList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The newest list, open: each item with a mark and a word, Done, In progress or To do. */
export const Latest: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", {
        name: "Todo list · 2 of 4 done, 1 in progress",
      }),
    ).toHaveAttribute("aria-expanded", "true");
    const items = canvas.getAllByRole("listitem");
    await expect(items.map((i) => i.textContent)).toEqual([
      "✓DoneList the depot alert routes",
      "✓DoneMove every route to depot-new",
      "●In progressCheck the new queue",
      "○To doTell the depot desk",
    ]);
  },
};

/** An earlier list, folded to one line; a press opens it. */
export const Earlier: Story = {
  args: { todos: lists[0] ?? [], latest: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const line = canvas.getByRole("button", {
      name: "Todo list · 0 of 3 done, 1 in progress",
    });
    await expect(line).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByRole("list")).toBeNull();
    await userEvent.click(line);
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
  },
};

/** A list the host cut short: its line and a note under the items say so. */
export const CutShort: Story = {
  name: "Cut Short",
  args: { cut: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", {
        name: "Todo list · 2 of 4 done, 1 in progress, cut short",
      }),
    ).toBeVisible();
    await expect(
      canvas.getByText(/This list is too long to send whole/),
    ).toBeVisible();
  },
};

/** A cut list with no item sent never reads as one the agent cleared. */
export const CutShortEmpty: Story = {
  name: "Cut Short Empty",
  args: { todos: [], cut: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("The agent cleared its list.")).toBeNull();
    await expect(
      canvas.getByText(/This list is too long to send whole/),
    ).toBeVisible();
  },
};

/** Every item done. */
export const AllDone: Story = {
  name: "All Done",
  args: {
    todos: (lists[2] ?? []).map((t) => ({ ...t, state: "completed" as const })),
  },
};

/** The agent cleared its list: the line says Empty, and the note says so. */
export const Cleared: Story = {
  args: { todos: [] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("The agent cleared its list."),
    ).toBeVisible();
  },
};
