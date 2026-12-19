// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  samplePendingQuestion,
  samplePermissionCall,
  samplePermissionPrompt,
  sampleTerminalAddress,
  sampleTranscript,
  sampleTranscriptSession,
  sampleWaitingQuestion,
} from "@atlas/fixtures";
import type { ToolHandler } from "@atlas/runtime";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { AgentDetailSection } from "./AgentDetailSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

/** The agent open in Agents, drawn from the console's state on the stories' runtime. */
const openOn = (id: string, tools?: Record<string, ToolHandler>) => () => (
  <StoryConsole
    section="agents"
    width={1100}
    {...(tools ? { tools } : {})}
    open={(state) => state.agent.open(id)}
  >
    {(state) =>
      state.agent.row ? (
        <AgentDetailSection state={state} agent={state.agent.row} />
      ) : (
        <p>Reading the agents…</p>
      )
    }
  </StoryConsole>
);

const meta = {
  title: "Components/Console App/Agent Detail Section",
  tags: ["autodocs"],
  component: AgentDetailSection,
  args: { ...fromConsole, agent: undefined as never },
  argTypes: { ...consoleArgTypes, agent: { control: false } },
} satisfies Meta<typeof AgentDetailSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An agent in a Herdr terminal opens on Terminal: its Claude session as a chat, read through the host, and a line sent to it. */
export const TerminalChat: Story = {
  name: "Terminal, Chat",
  render: openOn("field"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chat = await canvas.findByRole("log", {
      name: "Conversation with Field Laptop",
    });
    await expect(
      await within(chat).findByRole("heading", { name: "Yard alerts moved" }),
    ).toBeVisible();
    await userEvent.type(
      canvas.getByRole("textbox", { name: "A message for Field Laptop" }),
      "Yes, the depot next",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(await canvas.findByText("Sent to server/t8.")).toBeVisible();
  },
};

/** The Screen switch in the header shows the plain screen, and pressed again, the chat. */
export const TerminalScreen: Story = {
  name: "Terminal, Screen",
  render: openOn("field"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("log", { name: "Conversation with Field Laptop" });
    const toggle = canvas.getByRole("button", { name: "Screen" });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const screen = await canvas.findByRole("region", {
      name: "Terminal screen of Field Laptop",
    });
    await expect(
      await within(screen).findByText(/Shall I move the depot alerts next/),
    ).toBeVisible();
    await userEvent.click(toggle);
    await expect(
      await canvas.findByRole("log", {
        name: "Conversation with Field Laptop",
      }),
    ).toBeVisible();
  },
};

/** A terminal with no Claude transcript shows its screen, says why, and offers no switch. */
export const TerminalNoTranscript: Story = {
  name: "Terminal, No Transcript",
  render: openOn("field", {
    "host:dashboard/herdr_thread": () => {
      // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this fake copies it
      throw {
        code: "tool_error",
        message: "no Claude transcript found for server/t8",
      };
    },
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(
        "This terminal has no Claude transcript, so it shows the screen.",
      ),
    ).toBeVisible();
    await expect(
      await canvas.findByRole("region", {
        name: "Terminal screen of Field Laptop",
      }),
    ).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Screen" })).toBeNull();
  },
};

/** The host refused the message: the reason shows above the box, and the text stays to send again. */
export const TerminalRefused: Story = {
  name: "Terminal, Refused",
  render: openOn("field", {
    "host:dashboard/herdr_send": (args) => {
      // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this fake copies it
      throw {
        code: "tool_error",
        message: `${String(args?.address)} waits on a prompt; answer it from Beam, so Enter does not pick a choice by mistake`,
      };
    },
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = await canvas.findByRole("textbox", {
      name: "A message for Field Laptop",
    });
    await userEvent.type(box, "Yes, the depot next{Enter}");
    await expect(
      await canvas.findByText(/^Not sent: server\/t8 waits on a prompt/),
    ).toBeVisible();
    await expect(box).toHaveValue("Yes, the depot next");
  },
};

/** A host error that came back as text, not as a failure: it reads as not sent, never as Sent. */
export const TerminalErrorAsText: Story = {
  name: "Terminal, Error as Text",
  render: openOn("field", {
    "host:dashboard/herdr_send": () => "hc get didn't print JSON",
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      await canvas.findByRole("textbox", {
        name: "A message for Field Laptop",
      }),
      "Yes, the depot next{Enter}",
    );
    await expect(
      await canvas.findByText("Not sent: hc get didn't print JSON."),
    ).toBeVisible();
    await expect(canvas.queryByText("Sent to server/t8.")).toBeNull();
  },
};

/** The host ran out of time while typing: the message may have gone, so it says so, never "Not sent". */
export const TerminalRanOutOfTime: Story = {
  name: "Terminal, Ran Out of Time",
  render: openOn("field", {
    "host:dashboard/herdr_send": (args) => ({
      structuredContent: {
        address: args?.address,
        sent: null,
        unsure: true,
        reason: "hc send took longer than 15 seconds",
      },
    }),
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      await canvas.findByRole("textbox", {
        name: "A message for Field Laptop",
      }),
      "Yes, the depot next{Enter}",
    );
    await expect(
      await canvas.findByText(
        /^It may have been sent, and no answer came back: hc send took longer than 15 seconds\. Check the screen/,
      ),
    ).toBeVisible();
  },
};

/** Every `herdr_answer` call the Question story's host received, in order. */
const answered: Array<Record<string, unknown>> = [];

/** The host while server/t8 waits: Herdr reports it blocked on this, the transcript ends on these steps, and answers are kept. */
const waitingOn = (
  blocked: unknown,
  steps: readonly unknown[],
): Record<string, ToolHandler> => ({
  "host:dashboard/herdr_agents": () => ({
    structuredContent: {
      local: "server",
      fetchedAt: "2026-10-19T07:30:00.000Z",
      machines: [],
      hiddenFinished: 0,
      terminals: [
        {
          address: sampleTerminalAddress,
          machine: "server",
          terminal: "t8",
          agent: "claude-code",
          folder: "depot",
          cwd: "/work/depot",
          state: "live",
          status: "blocked",
          where: "Field Laptop / 1",
          space: "Field Laptop",
          tab: "1",
          turn: 13,
          blocked,
        },
      ],
    },
  }),
  "host:dashboard/herdr_thread": (args) => ({
    structuredContent: {
      address: args?.address,
      sessionId: sampleTranscriptSession,
      size: 1,
      from: args?.after ?? 0,
      entries: args?.after === undefined ? [...sampleTranscript, ...steps] : [],
    },
  }),
  "host:dashboard/herdr_answer": (args) => {
    answered.push(args ?? {});
    return {
      structuredContent: {
        address: args?.address,
        question: args?.question,
        answered: true,
        choice: args?.choice,
      },
    };
  },
});

/** The terminal waits on a question: the answer form in the chat sends the pick through Beam's `herdr_answer`, with Herdr's words for the question and every question's answer. */
export const TerminalQuestion: Story = {
  name: "Terminal, Question",
  render: openOn(
    "field",
    waitingOn(sampleWaitingQuestion, samplePendingQuestion),
  ),
  play: async ({ canvasElement }) => {
    answered.length = 0;
    const canvas = within(canvasElement);
    const chat = await canvas.findByRole("log", {
      name: "Conversation with Field Laptop",
    });
    await userEvent.click(
      await within(chat).findByRole("radio", { name: /^depot-new/ }),
    );
    await userEvent.click(within(chat).getByRole("button", { name: "Send" }));
    await waitFor(() =>
      expect(answered).toEqual([
        {
          address: sampleTerminalAddress,
          question: sampleWaitingQuestion.question,
          answers: [
            {
              question: expect.stringContaining("Which queue should"),
              picks: ["depot-new (Recommended)"],
            },
          ],
        },
      ]),
    );
  },
};

/** The terminal waits on a permission prompt: under the running Bash call, its own rows, and own words sent on its row for them. */
export const TerminalPermission: Story = {
  name: "Terminal, Permission",
  render: openOn(
    "field",
    waitingOn(samplePermissionPrompt, samplePermissionCall),
  ),
  play: async ({ canvasElement }) => {
    answered.length = 0;
    const canvas = within(canvasElement);
    const form = await canvas.findByRole("form", {
      name: "Answer the permission prompt",
    });
    await userEvent.type(
      within(form).getByRole("textbox", {
        name: "No, and tell Claude what to do differently",
      }),
      "Use the depot folder",
    );
    await userEvent.click(within(form).getByRole("button", { name: "Send" }));
    await waitFor(() =>
      expect(answered).toEqual([
        {
          address: sampleTerminalAddress,
          question: samplePermissionPrompt.message,
          text: "Use the depot folder",
        },
      ]),
    );
  },
};

/** Before the host has answered the first read. */
export const TerminalWaiting: Story = {
  name: "Terminal, Waiting",
  render: openOn("field", {
    "host:dashboard/herdr_thread": () => new Promise(() => undefined),
  }),
  play: async ({ canvasElement }) => {
    const [first] = await within(canvasElement).findAllByText(
      "Reading the conversation…",
    );
    await expect(first).toBeVisible();
  },
};

/** The host could not read the terminal: a quiet line with its reason. */
export const TerminalNotReachable: Story = {
  name: "Terminal, Not Reachable",
  render: openOn("field", {
    "host:dashboard/herdr_thread": () => {
      // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this fake copies it
      throw {
        code: "tool_error",
        message: "Herdr isn't installed on this computer",
      };
    },
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("Terminal not reachable"),
    ).toBeVisible();
    await expect(
      await canvas.findByText(/Herdr isn't installed on this computer/),
    ).toBeVisible();
  },
};

/** Plan: what it is doing and the tasks it works on; the switch keeps its choice while the agent is open. */
export const Plan: Story = {
  render: openOn("ops-desk"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const view = await canvas.findByRole("group", { name: "View" });
    await userEvent.click(within(view).getByRole("button", { name: "Plan" }));
    await expect(
      within(view).getByRole("button", { name: "Plan" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      await canvas.findByText("Moving the depot alerts to the new queue"),
    ).toBeVisible();
    const [task] = await canvas.findAllByRole("button", {
      name: /Move the depot alerts to the new queue/,
    });
    await expect(task).toBeVisible();
  },
};

/** An agent outside Herdr: no screen, a message through Commander, and the messages it sent Atlas on the right. */
export const OutsideHerdr: Story = {
  name: "Outside Herdr",
  render: openOn("ops-desk"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("Move the alerts tonight or tomorrow?"),
    ).toBeVisible();
    await expect(
      canvas.getByRole("form", { name: "Message Ops Desk" }),
    ).toBeVisible();
  },
};

/** Shortcuts at the bottom of the metadata column, where Conversation was: one fills the send box; one the terminal lacks is dimmed. */
export const Shortcuts: Story = {
  render: openOn("field"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("heading", { name: "Shortcuts" }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("heading", { name: "Conversation" }),
    ).toBeNull();
    const restart = canvas.getByRole("button", { name: /^Restart sessions/ });
    await waitFor(() =>
      expect(restart).toHaveAttribute("aria-disabled", "true"),
    );
    await userEvent.click(canvas.getByRole("button", { name: /^Commit/ }));
    const box = canvas.getByRole("textbox", {
      name: "A message for Field Laptop",
    });
    await waitFor(() => expect(box).toHaveValue("/git:commit "));
    await expect(box).toHaveFocus();
  },
};

/** What reached the host's herdr_send in the Files story. */
const typed: string[] = [];

/** A file attached to a message goes to the host first, and the message then names it with an @ mention. */
export const TerminalFiles: Story = {
  name: "Terminal, Files",
  render: openOn("field", {
    "host:dashboard/herdr_send": (args) => {
      typed.push(String(args?.text));
      return { structuredContent: { address: args?.address, sent: true } };
    },
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = await canvas.findByRole("textbox", {
      name: "A message for Field Laptop",
    });
    const picker =
      canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!;
    await userEvent.upload(
      picker,
      new File(["gate,route\n4,north"], "yard-routes.csv"),
    );
    await userEvent.type(box, "Read the routes{Enter}");
    await expect(await canvas.findByText("Sent to server/t8.")).toBeVisible();
    await expect(typed.at(-1)).toBe(
      "Read the routes\n\n@/tmp/atlas-uploads/server-t8/up.Story1/yard-routes.csv",
    );
  },
};
