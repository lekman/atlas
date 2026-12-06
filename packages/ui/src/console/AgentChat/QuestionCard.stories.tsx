import { samplePendingQuestion, sampleQuestionsCall } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { AskQuestions } from "../ask-questions";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { QuestionCard } from "./QuestionCard";

/** The questions of a sample call. */
const questionsOf = (steps: readonly { role: string; input?: string }[]) =>
  AskQuestions.read(steps.find((s) => s.role === "tool")?.input) ?? [];

const [depot] = questionsOf(samplePendingQuestion);
const [gate, notify] = questionsOf(sampleQuestionsCall);

const meta = {
  title: "Components/Console/Agent Chat/Question Card",
  tags: ["autodocs"],
  component: QuestionCard,
  args: {
    question: depot!,
    answer: null,
    state: "waiting",
    onAnswer: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <QuestionCard {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof QuestionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The terminal waits on the question: each choice is a button, and a click answers with its label as the terminal lists it. */
export const Waiting: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Depot queue")).toBeVisible();
    await expect(canvas.getByText("Recommended")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: /^depot-new\s*Recommended/ }),
    );
    await expect(args.onAnswer).toHaveBeenCalledWith({
      choice: "depot-new (Recommended)",
    });
  },
};

/** An answer that is none of the choices goes to the terminal's own-words row. */
export const OwnWords: Story = {
  name: "Own Words",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const answer = canvas.getByRole("button", { name: "Answer" });
    await expect(answer).toBeDisabled();
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Or answer in your own words" }),
      "Ask the depot crew first",
    );
    await userEvent.click(answer);
    await expect(args.onAnswer).toHaveBeenCalledWith({
      text: "Ask the depot crew first",
    });
  },
};

/** The call waits, but Herdr has not reported the terminal waiting on this question: the choices show, and no button answers. */
export const WaitingInTheTerminal: Story = {
  name: "Waiting in the Terminal",
  args: { onAnswer: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(
      canvas.getByText("Waiting for an answer in the terminal."),
    ).toBeVisible();
  },
};

/** Answered: the answer under the card, the choice taken marked Chosen, the rest dimmed, and no buttons. */
export const Answered: Story = {
  args: { state: "answered", answer: "depot-new (Recommended)" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByText("Chosen")).toBeVisible();
    await expect(canvas.getByText("depot-new (Recommended)")).toBeVisible();
    const rows = canvasElement.querySelectorAll("[data-dimmed]");
    await expect(rows).toHaveLength(2);
  },
};

/** A question that takes several answers: Choose any, and each answer taken marked Chosen. */
export const SeveralAnswers: Story = {
  name: "Several Answers",
  args: {
    question: notify!,
    state: "answered",
    answer: "Yard crew, Night shift",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Choose any")).toBeVisible();
    await expect(canvas.getAllByText("Chosen")).toHaveLength(2);
  },
};

/** The terminal waits on a question of several answers: the buttons would pick only one, so it says to answer in the terminal. */
export const SeveralAnswersWaiting: Story = {
  name: "Several Answers, Waiting",
  args: { question: notify! },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(
      canvas.getByText(
        "This question takes several answers. Answer it in the terminal.",
      ),
    ).toBeVisible();
  },
};

/** An answer in the person's own words, which matches no choice. */
export const AnsweredInOwnWords: Story = {
  name: "Answered in Own Words",
  args: {
    question: gate!,
    state: "answered",
    answer: "Ask the gate team first",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Answered in own words")).toBeVisible();
    await expect(canvas.queryByText("Chosen")).toBeNull();
  },
};

/** The answer did not go: the reason shows under the choices, which still answer. */
export const NotSent: Story = {
  name: "Not Sent",
  args: {
    failed: "Not sent: the question in server/t8 changed; read it again.",
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(/^Not sent: the question/),
    ).toBeVisible();
  },
};

/** The question was turned down in the terminal, so it has no answer. */
export const Declined: Story = {
  args: { state: "declined", onAnswer: undefined },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "Not answered. The question was turned down in the terminal.",
      ),
    ).toBeVisible();
  },
};
