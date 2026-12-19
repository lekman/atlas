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
import { MapBeamForm } from ".";

const item = (mode: "question" | "permission") => ({
  kind: "herdr" as const,
  id: "server/t8",
  worker: "Ops Desk",
  herdr: { address: "server/t8", mode },
});

/** The depot question as Herdr reads it, with its choices. */
const single = HerdrAskForms.of({
  ...sampleWaitingQuestion,
  options: ["depot-new (Recommended)", "yard-new", "Leave them on depot-old"],
})!;

const meta = {
  title: "Components/Console/Map Beam Form",
  tags: ["autodocs"],
  component: MapBeamForm,
  args: {
    item: item("question"),
    form: single,
    pending: false,
    onSend: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={420}>
      <MapBeamForm {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MapBeamForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A single-select question in the Map's beam window: a pick goes out as Beam sends it, the call's replies. */
export const SingleSelect: Story = {
  name: "Single Select",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /^yard-new/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith({
      replies: [expect.objectContaining({ picks: ["yard-new"] })],
    });
  },
};

/** Own words in the Other row answer the question on the Map. */
export const OwnWords: Story = {
  name: "Own Words",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Other" }),
      "Ask the crew",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith({
      replies: [expect.objectContaining({ picks: [], other: "Ask the crew" })],
    });
  },
};

/** A call of two questions, the second multi-select, answered on the Map in one go. */
export const SeveralQuestions: Story = {
  name: "Several Questions",
  args: { form: HerdrAskForms.of(sampleWaitingCallDetail)! },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /^North yard/ }));
    await userEvent.click(canvas.getByRole("checkbox", { name: /^Gate 1/ }));
    await userEvent.click(canvas.getByRole("checkbox", { name: /^Gate 2/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith({
      replies: [
        expect.objectContaining({ picks: ["North yard (Recommended)"] }),
        expect.objectContaining({ picks: ["Gate 1", "Gate 2"] }),
      ],
    });
  },
};

/** A permission prompt on the Map: its own rows, sent as the row's label, or own words on its row for them. */
export const PermissionPrompt: Story = {
  name: "Permission Prompt",
  args: {
    item: item("permission"),
    form: HerdrAskForms.of(samplePermissionPrompt)!,
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: "No" }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith({ choice: "No" });
  },
};
