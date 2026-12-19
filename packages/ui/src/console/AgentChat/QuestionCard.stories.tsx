// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { samplePendingQuestion, sampleQuestionsCall } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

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
  },
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <QuestionCard {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof QuestionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The call waits, but Herdr has not reported the terminal waiting on it: the choices show, and nothing answers. */
export const Waiting: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Depot queue")).toBeVisible();
    await expect(canvas.getByText("Recommended")).toBeVisible();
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

/** The question was turned down in the terminal, so it has no answer. */
export const Declined: Story = {
  args: { state: "declined" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "Not answered. The question was turned down in the terminal.",
      ),
    ).toBeVisible();
  },
};
