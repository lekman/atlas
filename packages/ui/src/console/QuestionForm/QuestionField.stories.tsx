// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  samplePermissionPrompt,
  sampleWaitingCallDetail,
} from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { HerdrAskForms } from "../herdr-ask-form";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { QuestionField } from "./QuestionField";

const call = HerdrAskForms.of(sampleWaitingCallDetail)!;
const permission = HerdrAskForms.of(samplePermissionPrompt)!;

const meta = {
  title: "Components/Console/Question Form/Question Field",
  tags: ["autodocs"],
  component: QuestionField,
  args: {
    question: call.questions[0]!,
    reply: { question: call.questions[0]!.question, picks: [], other: "" },
    other: "Other",
    onPick: fn(),
    onWrite: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <QuestionField {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof QuestionField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A single-select question: radio buttons on the right, the recommended row marked, and a click on a row's words picks it. */
export const SingleSelect: Story = {
  name: "Single Select",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("group", { name: /Which yard/ }),
    ).toBeVisible();
    await expect(canvas.getAllByRole("radio")).toHaveLength(2);
    await userEvent.click(canvas.getByText("Its crews start an hour earlier."));
    await expect(args.onPick).toHaveBeenCalledWith("South yard");
  },
};

/** A multi-select question: Choose any, checkboxes, the picks so far ticked, and the own words as typed. */
export const MultiSelect: Story = {
  name: "Multi Select",
  args: {
    question: call.questions[1]!,
    reply: {
      question: call.questions[1]!.question,
      picks: ["Gate 2"],
      other: "the fence",
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Choose any")).toBeVisible();
    await expect(
      canvas.getByRole("checkbox", { name: /^Gate 2/ }),
    ).toBeChecked();
    await expect(canvas.getByRole("textbox", { name: "Other" })).toHaveValue(
      "the fence",
    );
  },
};

/** A permission prompt's rows, with its own label on the row for own words. */
export const PermissionPrompt: Story = {
  name: "Permission Prompt",
  args: {
    question: permission.questions[0]!,
    reply: {
      question: permission.questions[0]!.question,
      picks: [],
      other: "",
    },
    other: permission.other,
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("radio")).toHaveLength(4);
    await userEvent.type(
      canvas.getByRole("textbox", {
        name: "No, and tell Claude what to do differently",
      }),
      "x",
    );
    await expect(args.onWrite).toHaveBeenCalledWith("x");
  },
};
