import type { CommanderRequest, WaitingItem } from "@atlas/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { CommanderAnswer } from "./CommanderAnswer";
import { stubCommander } from "./console/tests/stubs";

const ask: WaitingItem = {
  kind: "commander",
  id: "a1",
  worker: "Halcyon",
  ask: "Which depot goes first?",
  options: [{ label: "North depot" }, { label: "Harbour depot" }],
};

const answered = (
  state: CommanderRequest["state"],
  summary?: string,
): Record<string, CommanderRequest> => ({
  "ask:commander:a1": {
    id: "r1",
    ref: "ask:commander:a1",
    action: "answer",
    state,
    requestedAt: "2026-10-22T09:00:00Z",
    answer: { choice: "North depot" },
    ...(summary ? { summary } : {}),
  },
});

const meta = {
  title: "Sidebar/Details/Commander Answer",
  component: CommanderAnswer,
  tags: ["autodocs"],
  args: { item: ask, commander: stubCommander(), operator: "Robin" },
} satisfies Meta<typeof CommanderAnswer>;

export default meta;
type Story = StoryObj<typeof meta>;

const asked = stubCommander();

/** An ask from a worker: choosing an option sends it through Commander. */
export const Ask: Story = {
  args: { commander: asked },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /North depot/ }));
    await userEvent.click(
      canvas.getByRole("button", { name: "Send to Halcyon" }),
    );
    await expect(asked.sent).toContain("answer a1");
  },
};

/** Commander handed the answer on: the form says who has it. */
export const Answered: Story = {
  args: { commander: stubCommander(answered("done")) },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText("Halcyon has your answer."),
    ).toBeVisible();
  },
};

/** The answer did not go out: the form says so, with Commander's reason. */
export const NotSent: Story = {
  name: "Not Sent",
  args: { commander: stubCommander(answered("failed", "The inbox is full.")) },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText("The inbox is full."),
    ).toBeVisible();
  },
};

/** A task on hold for the operator to do: a note instead of an answer form, so nothing collects answers. */
export const SomethingToDo: Story = {
  name: "Something To Do",
  args: {
    item: {
      kind: "task",
      ref: "db:t-9",
      title: "Sign the depot lease",
      ask: "Robin",
      act: true,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "something to do, not a question",
    );
    await expect(canvas.queryByRole("button")).not.toBeInTheDocument();
  },
};
