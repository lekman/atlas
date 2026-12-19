// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  samplePermissionPrompt,
  samplePendingQuestion,
  sampleWaitingCallDetail,
} from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import { AskQuestions } from "../ask-questions";
import { HerdrAskForms } from "../herdr-ask-form";
import { QuestionDrafts } from "../question-drafts";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { QuestionForm, type QuestionFormProps } from ".";

const single =
  AskQuestions.read(
    samplePendingQuestion.find((s) => s.role === "tool")?.input ?? "",
  ) ?? [];
const call = HerdrAskForms.of(sampleWaitingCallDetail)!;
const permission = HerdrAskForms.of(samplePermissionPrompt)!;

const meta = {
  title: "Components/Console/Question Form",
  tags: ["autodocs"],
  component: QuestionForm,
  args: { questions: single, label: "Answer Kestrel", onSend: fn() },
  render: (args) => (
    <ConsoleComponentFrame>
      <QuestionForm {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof QuestionForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A single-select question: a click on a row picks it, a click on another moves the pick, and Send sends it. */
export const SingleSelect: Story = {
  name: "Single Select",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const send = canvas.getByRole("button", { name: "Send" });
    await expect(send).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(canvas.getByText("yard-new"));
    await userEvent.click(canvas.getByRole("radio", { name: /^depot-new/ }));
    await expect(
      canvas.getByRole("radio", { name: /^yard-new/ }),
    ).not.toBeChecked();
    await userEvent.click(send);
    await expect(args.onSend).toHaveBeenCalledWith([
      {
        question: single[0]!.question,
        picks: ["depot-new (Recommended)"],
        other: "",
      },
    ]);
  },
};

/** Words in the Other row answer a single-select question in place of a pick, and clear the pick. */
export const OwnWords: Story = {
  name: "Own Words",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /^yard-new/ }));
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Other" }),
      "Split them by gate",
    );
    await expect(
      canvas.getByRole("radio", { name: /^yard-new/ }),
    ).not.toBeChecked();
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith([
      { question: single[0]!.question, picks: [], other: "Split them by gate" },
    ]);
  },
};

/** A multi-select question takes any picks, a box on the right of each row, with words beside them. */
export const MultiSelect: Story = {
  name: "Multi Select",
  args: { questions: call.questions.slice(1) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("checkbox", { name: /^Gate 3/ }));
    await userEvent.click(canvas.getByText("Gate 1"));
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Other" }),
      "the west fence",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith([
      {
        question: call.questions[1]!.question,
        picks: ["Gate 1", "Gate 3"],
        other: "the west fence",
      },
    ]);
  },
};

/** A call of two questions is answered in one go: Send waits until both have an answer. */
export const SeveralQuestions: Story = {
  name: "Several Questions",
  args: { questions: call.questions },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const send = canvas.getByRole("button", { name: "Send" });
    const yard = canvas.getByRole("group", { name: /Which yard opens first/ });
    const gates = canvas.getByRole("group", {
      name: /Which gates need a check/,
    });
    await userEvent.click(
      within(yard).getByRole("radio", { name: /^South yard/ }),
    );
    await expect(send).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(
      within(gates).getByRole("checkbox", { name: /^Gate 2/ }),
    );
    await userEvent.click(send);
    await expect(args.onSend).toHaveBeenCalledWith([
      {
        question: call.questions[0]!.question,
        picks: ["South yard"],
        other: "",
      },
      { question: call.questions[1]!.question, picks: ["Gate 2"], other: "" },
    ]);
  },
};

/** A permission prompt: its own rows, read from the screen, and its row for telling Claude what to do instead. */
export const PermissionPrompt: Story = {
  name: "Permission Prompt",
  args: { questions: permission.questions, other: permission.other },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("group", { name: /Approve Bash: mkdir/ }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("radio", { name: "Yes" }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith([
      {
        question: permission.questions[0]!.question,
        picks: ["Yes"],
        other: "",
      },
    ]);
    await userEvent.type(
      canvas.getByRole("textbox", {
        name: "No, and tell Claude what to do differently",
      }),
      "Use the depot folder",
    );
    await expect(canvas.getByRole("radio", { name: "Yes" })).not.toBeChecked();
  },
};

/** A permission prompt with no row for own words has only its rows. */
export const PermissionWithoutOwnWords: Story = {
  name: "Permission Without Own Words",
  args: { questions: permission.questions, other: null },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("textbox")).toBeNull();
  },
};

/** An answer on its way: the rows and Send wait. */
export const Sending: Story = {
  args: { pending: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("radio", { name: /^yard-new/ }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Sending…" }),
    ).toBeVisible();
  },
};

/** An answer that did not go says why under the form. */
export const Failed: Story = {
  args: {
    failed: "Not sent. The question in the terminal changed; read it again.",
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("alert")).toHaveTextContent(
      "Not sent",
    );
  },
};

/** The form shown again under a new parent, as on a beam switch or when a permission prompt moves in the chat. */
function ShownAgain(args: QuestionFormProps) {
  const [shown, setShown] = useState(0);
  return (
    <ConsoleComponentFrame>
      <button
        type="button"
        className="console-secondary"
        onClick={() => setShown((n) => n + 1)}
      >
        Show again
      </button>
      <button
        type="button"
        className="console-secondary"
        onClick={() => {
          QuestionDrafts.keep([], () => true);
          setShown((n) => n + 1);
        }}
      >
        Answered elsewhere
      </button>
      <div key={shown}>
        <QuestionForm {...args} />
      </div>
    </ConsoleComponentFrame>
  );
}

/**
 * A form that is shown again keeps the pick made before, since its draft
 * is kept by prompt. Send keeps it too, as the answer may fail; it goes
 * once the terminal no longer waits, whichever view answered.
 */
export const KeepsItsDraft: Story = {
  name: "Keeps Its Draft",
  args: { draft: QuestionDrafts.name("story/t3", "Which yard?") },
  render: (args) => <ShownAgain {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /^yard-new/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Show again" }));
    await expect(
      canvas.getByRole("radio", { name: /^yard-new/ }),
    ).toBeChecked();
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Show again" }));
    await expect(
      canvas.getByRole("radio", { name: /^yard-new/ }),
    ).toBeChecked();
    await userEvent.click(
      canvas.getByRole("button", { name: "Answered elsewhere" }),
    );
    await expect(
      canvas.getByRole("radio", { name: /^yard-new/ }),
    ).not.toBeChecked();
  },
};

/** Herdr's one question, then the whole call read from the transcript: the form starts again for both questions. */
function CallArrives(args: QuestionFormProps) {
  const [whole, setWhole] = useState(false);
  return (
    <ConsoleComponentFrame>
      <button
        type="button"
        className="console-secondary"
        onClick={() => setWhole(true)}
      >
        Read the whole call
      </button>
      <QuestionForm
        {...args}
        questions={whole ? call.questions : call.questions.slice(0, 1)}
      />
    </ConsoleComponentFrame>
  );
}

/** When the questions change under the form, every question of the new call takes an answer. */
export const QuestionsChange: Story = {
  name: "Questions Change",
  render: (args) => <CallArrives {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /^South yard/ }));
    await userEvent.click(
      canvas.getByRole("button", { name: "Read the whole call" }),
    );
    await userEvent.click(canvas.getByRole("radio", { name: /^South yard/ }));
    await userEvent.click(canvas.getByRole("checkbox", { name: /^Gate 2/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith([
      {
        question: call.questions[0]!.question,
        picks: ["South yard"],
        other: "",
      },
      { question: call.questions[1]!.question, picks: ["Gate 2"], other: "" },
    ]);
  },
};
