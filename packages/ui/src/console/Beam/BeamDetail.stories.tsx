// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { plainAsk, supportAsk } from "../../sidebar/stories/asks";
import { STORY_NOW } from "../../sidebar/stories/examples";
import { OPERATOR, waitingItems } from "../../sidebar/stories/waiting";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { BeamDetail } from "./BeamDetail";

const meta = {
  title: "Components/Console/Beam/Detail",
  tags: ["autodocs"],
  component: BeamDetail,
  args: {
    item: supportAsk,
    clientName: "Kestrel Freight",
    operator: OPERATOR,
    onSend: fn(),
    onDismiss: fn(),
    onCopy: fn(),
    onOpenTask: fn(),
    now: STORY_NOW,
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <BeamDetail {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof BeamDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A worker's ask with its options, the recommended one first: one picked and sent. */
export const Options: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("heading", { name: "Halcyon asks" }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("radio", { name: /^Ask their IT/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith({
      choice: "Ask their IT lead",
    });
  },
};

/** A task's ask, with its summary, a way to open the task, and Done for when it is already done. */
export const TaskAsk: Story = {
  name: "Task Ask",
  args: { item: waitingItems[0]!, onDone: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Open the task" }),
    );
    await expect(args.onOpenTask).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Done" }));
    await expect(args.onDone).toHaveBeenCalled();
  },
};

/** An open question, answered in the reader's own words. */
export const OwnWords: Story = {
  name: "Own Words",
  args: { item: plainAsk },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox"), "Meridian Labs");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith({ text: "Meridian Labs" });
  },
};

/** A Herdr permission prompt: no form, since Atlas never answers one. */
export const Permission: Story = {
  args: {
    item: {
      kind: "herdr",
      id: "server/t8",
      worker: "Ops Desk",
      ask: "Run the depot migration?",
      herdr: { address: "server/t8", mode: "permission" },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("form")).toBeNull();
  },
};

/** The last answer could not be sent, and a new one is on its way. */
export const Failed: Story = {
  args: { pending: true, failed: "Commander did not take the answer." },
};
