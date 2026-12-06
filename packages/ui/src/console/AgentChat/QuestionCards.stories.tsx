import {
  samplePendingQuestion,
  sampleQuestionsCall,
  sampleWaitingQuestion,
} from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { AskAnswers } from "../ask-answers";
import { AskQuestions } from "../ask-questions";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { QuestionCards } from "./QuestionCards";

const pendingInput =
  samplePendingQuestion.find((s) => s.role === "tool")?.input ?? "";
const callInput =
  sampleQuestionsCall.find((s) => s.role === "tool")?.input ?? "";
const callQuestions = AskQuestions.read(callInput) ?? [];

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
      waiting: { question: sampleWaitingQuestion.question, options: [] },
      onAnswer: fn(),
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

/** The terminal waits on the question as Herdr words it; a click answers with the choice. Show input opens the call's raw input. */
export const Waiting: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^yard-new\s*Shares/ }),
    );
    await expect(args.answering?.onAnswer).toHaveBeenCalledWith({
      choice: "yard-new",
    });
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

/** Of several questions, only the one the terminal waits on answers. */
export const SeveralQuestionsWaiting: Story = {
  name: "Several Questions, Waiting",
  args: {
    questions: callQuestions,
    answers: [null, null],
    input: callInput,
    answering: {
      waiting: {
        question: "Gate 4 has no route on yard-new. Add one now?",
        options: [],
      },
      onAnswer: fn(),
      pending: false,
      failed: null,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const gate = canvas.getByRole("region", { name: "Question · Gate 4" });
    const notify = canvas.getByRole("region", { name: "Question · Notify" });
    await expect(
      within(gate).getByRole("button", { name: /^Skip gate 4/ }),
    ).toBeVisible();
    await expect(within(notify).queryByRole("button")).toBeNull();
  },
};
