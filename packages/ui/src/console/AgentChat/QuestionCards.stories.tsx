// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  samplePendingQuestion,
  sampleQuestionsCall,
  sampleWaitingCall,
  sampleWaitingCallDetail,
  sampleWaitingQuestion,
} from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { AskAnswers } from "../ask-answers";
import { AskQuestions } from "../ask-questions";
import { HerdrAskForms } from "../herdr-ask-form";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { QuestionCards } from "./QuestionCards";

const inputOf = (steps: readonly { role: string; input?: string }[]) =>
  steps.find((s) => s.role === "tool")?.input ?? "";
const pendingInput = inputOf(samplePendingQuestion);
const callInput = inputOf(sampleQuestionsCall);
const callQuestions = AskQuestions.read(callInput) ?? [];
const yardInput = inputOf(sampleWaitingCall);

const meta = {
  title: "Components/Console/Agent Chat/Question Cards",
  tags: ["autodocs"],
  component: QuestionCards,
  args: {
    questions: AskQuestions.read(pendingInput) ?? [],
    answers: [null],
    state: "waiting",
    input: pendingInput,
    answering: {
      form: HerdrAskForms.of(sampleWaitingQuestion)!,
      onSend: fn(),
      pending: false,
      failed: null,
    },
  },
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <QuestionCards {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof QuestionCards>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The terminal waits on the question as Herdr words it: the answer form takes the card's place. Show input opens the call's raw input. */
export const Waiting: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /^yard-new/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.answering?.onSend).toHaveBeenCalledWith([
      expect.objectContaining({ picks: ["yard-new"], other: "" }),
    ]);
    const show = canvas.getByRole("button", { name: "Show input" });
    await userEvent.click(show);
    await expect(show).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByText(/"header": "Depot queue"/)).toBeVisible();
  },
};

/** Two questions in one call, answered: a card each, with its answer under it. */
export const SeveralQuestions: Story = {
  name: "Several Questions",
  args: {
    questions: callQuestions,
    answers: AskAnswers.read(
      sampleQuestionsCall.find((s) => s.role === "result")?.text ?? "",
      callQuestions,
    ),
    state: "answered",
    input: callInput,
    answering: null,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("region", { name: "Question · Gate 4" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("region", { name: "Question · Notify" }),
    ).toBeVisible();
    await expect(canvas.getByText(/Yard crew, Night shift$/)).toBeVisible();
    await expect(canvas.getAllByRole("button")).toHaveLength(1);
  },
};

/** A call of two questions that waits, the second multi-select: one form answers both in one go. */
export const SeveralQuestionsWaiting: Story = {
  name: "Several Questions, Waiting",
  args: {
    questions: AskQuestions.read(yardInput) ?? [],
    answers: [null, null],
    input: yardInput,
    answering: {
      form: HerdrAskForms.of(sampleWaitingCallDetail)!,
      onSend: fn(),
      pending: false,
      failed: null,
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /^North yard/ }));
    await userEvent.click(canvas.getByRole("checkbox", { name: /^Gate 1/ }));
    await userEvent.click(canvas.getByRole("checkbox", { name: /^Gate 3/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.answering?.onSend).toHaveBeenCalledWith([
      expect.objectContaining({ picks: ["North yard (Recommended)"] }),
      expect.objectContaining({ picks: ["Gate 1", "Gate 3"] }),
    ]);
  },
};

/** The terminal waits on another call: this one keeps its cards, and nothing in it answers. */
export const OtherCallWaiting: Story = {
  name: "Other Call Waiting",
  args: {
    questions: callQuestions,
    answers: [null, null],
    input: callInput,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("form")).toBeNull();
    await expect(
      canvas.getAllByText("Waiting for an answer in the terminal."),
    ).toHaveLength(2);
  },
};
