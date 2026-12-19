// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  sampleAnsweredQuestion,
  sampleCommandError,
  sampleFileCalls,
  sampleLocalCommand,
  samplePendingQuestion,
  samplePermissionCall,
  samplePermissionPrompt,
  sampleQuestionsCall,
  sampleTodoCalls,
  sampleTranscript,
  sampleWaitingCall,
  sampleWaitingCallDetail,
  sampleWaitingQuestion,
} from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { HerdrAskForms } from "../herdr-ask-form";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentChat } from ".";

/** A short exchange: the person asks, the agent answers. */
const short = sampleTranscript.filter((step) =>
  ["ask", "plan", "reply"].includes(step.id),
);

const meta = {
  title: "Components/Console/Agent Chat",
  tags: ["autodocs"],
  component: AgentChat,
  args: {
    agentName: "Field Laptop",
    entries: sampleTranscript,
    folder: "/work/depot",
  },
  render: (args) => (
    <ConsoleComponentFrame width={720}>
      <div style={{ height: 560, display: "flex", flexDirection: "column" }}>
        <AgentChat {...args} />
      </div>
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof AgentChat>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A short exchange: the person's messages on the right under You, the agent's under its name. */
export const ShortExchange: Story = {
  name: "Short Exchange",
  args: { entries: short },
  play: async ({ canvasElement }) => {
    const chat = within(canvasElement).getByRole("log", {
      name: "Conversation with Field Laptop",
    });
    const messages = chat.querySelectorAll(".console-chat-message");
    await expect([...messages].map((m) => m.getAttribute("data-from"))).toEqual(
      ["you", "agent", "you"],
    );
  },
};

/** The whole session, scrolled to the newest message: an answer with a heading, a table and highlighted code. */
export const MarkdownTableAndCode: Story = {
  name: "Markdown, Table and Code",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("heading", { name: "Yard alerts moved" }),
    ).toBeVisible();
    await expect(canvas.getByRole("table")).toBeVisible();
    await expect(canvasElement.querySelector(".hljs-string")).not.toBeNull();
    const chat = canvas.getByRole("log");
    await waitFor(() =>
      expect(
        chat.scrollHeight - chat.scrollTop - chat.clientHeight,
      ).toBeLessThanOrEqual(1),
    );
  },
};

/** Tool calls fold to one line each; a click opens one to its input and output. */
export const ToolCallsFolded: Story = {
  name: "Tool Calls, Folded and Open",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole("button", {
      name: "Bash · List the alert queues",
    });
    await expect(list).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(list);
    await expect(list).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByText(/depot-new\s+0 alerts/)).toBeVisible();
    await expect(
      canvas.getByRole("button", {
        name: "Bash · Check the new queue · Failed",
      }),
    ).toBeVisible();
  },
};

/** An edit shows as a diff in the chat, its file written from the terminal's folder. */
export const EditAsDiff: Story = {
  name: "Edit as a Diff",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", {
        name: "Edit · alerts/yard.toml · 1 added, 1 removed",
      }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByText('queue = "yard-new"')).toBeVisible();
  },
};

/** The edits of a move and the agent's todo list as it changes: diffs, a failed edit, a written file, and only the newest list open. */
export const EditsAndTodoLists: Story = {
  name: "Edits and Todo Lists",
  args: { entries: [...sampleTodoCalls, ...sampleFileCalls] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const lists = canvas.getAllByRole("button", { name: /^Todo list/ });
    await expect(lists.map((l) => l.getAttribute("aria-expanded"))).toEqual([
      "false",
      "false",
      "true",
    ]);
    await expect(
      canvas.getByRole("button", {
        name: "Edit · alerts/gates.toml · 1 added, 1 removed · Failed",
      }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", {
        name: "Write · alerts/routes.toml · 42 lines",
      }),
    ).toBeVisible();
  },
};

/** A long output is clipped to its first lines, and Show all shows the rest. */
export const LongToolOutput: Story = {
  name: "Long Tool Output",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Bash · Show every alert on yard-old",
      }),
    );
    await expect(canvas.queryByText(/alert-40/)).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: /^Show all/ }));
    await expect(canvas.getByText(/alert-40/)).toBeVisible();
  },
};

/** Thinking and a task notification fold small, never as the person speaking; a slash command is a chip on the person's side. */
export const Notices: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Thinking" }),
    ).toBeVisible();
    await expect(canvas.getByText("/clear")).toBeVisible();
    await expect(
      canvas.getByRole("button", {
        name: "Task notification · Background check of yard-new finished",
      }),
    ).toBeVisible();
  },
};

/** The agent asks a question and the terminal waits on it: the answer form in the card's place, through `answering`. */
export const QuestionWaiting: Story = {
  name: "Question, Waiting",
  args: {
    entries: [...short, ...samplePendingQuestion],
    answering: {
      form: HerdrAskForms.of(sampleWaitingQuestion)!,
      onSend: fn(),
      pending: false,
      failed: null,
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("radio", { name: /^depot-new/ }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.answering?.onSend).toHaveBeenCalledWith([
      expect.objectContaining({ picks: ["depot-new (Recommended)"] }),
    ]);
    await expect(canvas.queryByText(/^No output yet/)).toBeNull();
  },
};

/** A call of two questions waits: one form answers both, the first in own words and the second with a pick. */
export const SeveralQuestionsWaiting: Story = {
  name: "Several Questions, Waiting",
  args: {
    entries: [...short, ...sampleWaitingCall],
    answering: {
      form: HerdrAskForms.of(sampleWaitingCallDetail)!,
      onSend: fn(),
      pending: false,
      failed: null,
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const form = await canvas.findByRole("form", {
      name: "Answer the question",
    });
    const gates = within(form).getByRole("group", { name: /Which gates/ });
    await userEvent.type(
      within(form).getAllByRole("textbox", { name: "Other" })[0]!,
      "West yard",
    );
    await userEvent.click(
      within(gates).getByRole("checkbox", { name: /^Gate 2/ }),
    );
    await userEvent.click(within(form).getByRole("button", { name: "Send" }));
    await expect(args.answering?.onSend).toHaveBeenCalledWith([
      expect.objectContaining({ picks: [], other: "West yard" }),
      expect.objectContaining({ picks: ["Gate 2"], other: "" }),
    ]);
  },
};

/** A Bash call waits on a permission prompt: under the running call, the prompt's own rows and its row for own words. */
export const PermissionWaiting: Story = {
  name: "Permission, Waiting",
  args: {
    entries: [...short, ...samplePermissionCall],
    answering: {
      form: HerdrAskForms.of(samplePermissionPrompt)!,
      onSend: fn(),
      pending: false,
      failed: null,
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const form = await canvas.findByRole("form", {
      name: "Answer the permission prompt",
    });
    await expect(
      canvas.getByRole("button", {
        name: /^Bash · Make the yard routes folder · Running/,
      }),
    ).toBeVisible();
    await userEvent.type(
      within(form).getByRole("textbox", {
        name: "No, and tell Claude what to do differently",
      }),
      "Use the depot folder",
    );
    await userEvent.click(within(form).getByRole("button", { name: "Send" }));
    await expect(args.answering?.onSend).toHaveBeenCalledWith([
      expect.objectContaining({ picks: [], other: "Use the depot folder" }),
    ]);
  },
};

/** The same question answered, and a call of two questions: each card shows its answer, and no choice is a button. */
export const QuestionsAnswered: Story = {
  name: "Questions, Answered",
  args: {
    entries: [...short, ...sampleAnsweredQuestion, ...sampleQuestionsCall],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getAllByRole("region", { name: /^Question/ }),
    ).toHaveLength(3);
    await expect(canvas.getAllByText("Chosen")).toHaveLength(4);
    await expect(
      canvas.queryByRole("button", { name: /^depot-new\s*Recommended/ }),
    ).toBeNull();
  },
};

/** /context and a /model that failed: each command a chip on the person's side, its output under it, the caveat left out. */
export const LocalCommands: Story = {
  name: "Local Commands",
  args: { entries: [...short, ...sampleLocalCommand, ...sampleCommandError] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("/context")).toBeVisible();
    await expect(
      canvas.getByRole("heading", { name: "Context usage" }),
    ).toBeVisible();
    await expect(
      canvas.getByText(/^Model 'depot-fast' not found/),
    ).toBeVisible();
    await expect(canvas.queryByText(/Caveat/)).toBeNull();
  },
};

/** Before the first read answered. */
export const Waiting: Story = {
  args: { entries: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Reading the conversation…"),
    ).toBeVisible();
  },
};

/** A session with nothing said yet. */
export const Empty: Story = {
  args: { entries: [] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Nothing said in this session yet."),
    ).toBeVisible();
  },
};
