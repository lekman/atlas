// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  samplePermissionPrompt,
  sampleWaitingCallDetail,
  sampleWaitingQuestion,
} from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { HerdrAskForms } from "../herdr-ask-form";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { HerdrAskDetail } from ".";

const item = (mode: "question" | "permission", ask: string) => ({
  kind: "herdr" as const,
  id: "server/t8",
  worker: "Ops Desk",
  ask,
  since: "2026-10-19T07:40:00Z",
  herdr: { address: "server/t8", mode },
});

/** The depot question as Herdr reads it, with its choices. */
const single = HerdrAskForms.of({
  ...sampleWaitingQuestion,
  options: ["depot-new (Recommended)", "yard-new", "Leave them on depot-old"],
})!;

const meta = {
  title: "Components/Console/Herdr Ask Detail",
  tags: ["autodocs"],
  component: HerdrAskDetail,
  args: {
    item: item("question", sampleWaitingQuestion.question),
    form: single,
    clientName: "Kestrel Freight",
    onSend: fn(),
    onCopy: fn(),
    now: new Date("2026-10-19T07:52:00Z"),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <HerdrAskDetail {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof HerdrAskDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A single-select question open in Beam: a row picked and sent, with no multi-select note in the way. */
export const SingleSelect: Story = {
  name: "Single Select",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("heading", { name: "Ops Desk asks" }),
    ).toBeVisible();
    await expect(canvas.queryByText(/Answer it in the terminal/)).toBeNull();
    await userEvent.click(canvas.getByRole("radio", { name: /^yard-new/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith([
      expect.objectContaining({ picks: ["yard-new"] }),
    ]);
  },
};

/** A call of two questions, the second multi-select, answered in one go with own words on the second. */
export const SeveralQuestions: Story = {
  name: "Several Questions",
  args: {
    item: item("question", sampleWaitingCallDetail.question),
    form: HerdrAskForms.of(sampleWaitingCallDetail)!,
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const gates = canvas.getByRole("group", { name: /Which gates/ });
    await userEvent.click(canvas.getByRole("radio", { name: /^South yard/ }));
    await userEvent.click(
      within(gates).getByRole("checkbox", { name: /^Gate 1/ }),
    );
    await userEvent.type(
      within(gates).getByRole("textbox", { name: "Other" }),
      "the fence",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith([
      expect.objectContaining({ picks: ["South yard"], other: "" }),
      expect.objectContaining({ picks: ["Gate 1"], other: "the fence" }),
    ]);
  },
};

/** A permission prompt: its real rows as the screen shows them, each one a pick, and its row for own words. */
export const PermissionPrompt: Story = {
  name: "Permission Prompt",
  args: {
    item: item("permission", samplePermissionPrompt.message),
    form: HerdrAskForms.of(samplePermissionPrompt)!,
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Permission prompt")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("radio", { name: /^Yes, and don't ask again/ }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith([
      expect.objectContaining({ picks: [samplePermissionPrompt.options[1]] }),
    ]);
    await expect(
      canvas.getByRole("textbox", {
        name: "No, and tell Claude what to do differently",
      }),
    ).toBeVisible();
  },
};
