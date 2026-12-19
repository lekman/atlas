// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  samplePermissionPrompt,
  sampleWaitingCallDetail,
} from "@atlas/fixtures";
import type { ToolHandler } from "@atlas/runtime";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { BeamDetailSection } from "./BeamDetailSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Beam Detail Section",
  tags: ["autodocs"],
  component: BeamDetailSection,
  args: { ...fromConsole, row: undefined as never },
  argTypes: { ...consoleArgTypes, row: { control: false } },
  render: () => (
    <StoryConsole
      section="beam"
      open={(state) => state.beam.setSelected("ask:question:q1")}
    >
      {(state) =>
        state.beam.row ? (
          <BeamDetailSection state={state} row={state.beam.row} />
        ) : (
          <p>Answer sent, or still reading the asks.</p>
        )
      }
    </StoryConsole>
  ),
} satisfies Meta<typeof BeamDetailSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A question from Commander with its choices, the recommended one first. */
export const Question: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(/Which day suits the Kestrel depot review/),
    ).toBeVisible();
  },
};

/** Answering sends the choice to Commander, and the ask closes once Commander has it. */
export const Answer: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("radio", { name: /Thursday/ }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(
      await canvas.findByText("Answer sent, or still reading the asks."),
    ).toBeVisible();
  },
};

/** Field Laptop's terminal, finished with a To do list for the reader. */
const holding = {
  "host:dashboard/herdr_agents": () => ({
    structuredContent: {
      local: "server",
      machines: [{ name: "server", state: "connected" }],
      terminals: [
        {
          address: "server/t8",
          agent: "claude-code",
          state: "live",
          status: "done",
          space: "Field Laptop",
          tab: "1",
          lastSaid: {
            at: new Date().toISOString(),
            text: "Moved the yard alerts.\n\n**To do**\n1. Approve the yard queue change.",
          },
        },
      ],
    },
  }),
  // The host ran out of time while `hc send` typed, so the reply may have gone.
  "host:dashboard/herdr_send": () => ({
    structuredContent: { sent: null, unsure: true, reason: "hc timed out" },
  }),
};

/** A reply to a holding agent that may not have gone stays open and says so, so it is not lost. */
export const ReplyMayHaveGone: Story = {
  name: "Reply May Have Gone",
  render: () => (
    <StoryConsole
      section="beam"
      tools={holding}
      open={(state) => state.beam.setSelected("ask:herdr:server/t8")}
    >
      {(state) =>
        state.beam.row ? (
          <BeamDetailSection state={state} row={state.beam.row} />
        ) : (
          <p>Reply closed.</p>
        )
      }
    </StoryConsole>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByRole("textbox"), "Approved");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "It may have been sent, and no answer came back: hc timed out. Check the screen before you send it again.",
    );
    await expect(canvas.queryByText("Reply closed.")).toBeNull();
  },
};

/** A Herdr ask names the agent that waits; Open agent shows it in Agents, on its live terminal, and the ask closes. */
export const OpenAgent: Story = {
  name: "Open Agent",
  render: () => (
    <StoryConsole
      section="beam"
      open={(state) => state.beam.setSelected("ask:herdr:laptop/t2")}
    >
      {(state) => (
        <>
          {state.beam.row ? (
            <BeamDetailSection state={state} row={state.beam.row} />
          ) : null}
          <p>
            Section {state.section}, agent {state.agent.row?.name ?? "none"},
            view {state.agent.view}
          </p>
        </>
      )}
    </StoryConsole>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Open agent Scratch" }),
    );
    await expect(
      await canvas.findByText("Section agents, agent Scratch, view terminal"),
    ).toBeVisible();
  },
};

/** What the host's `herdr_answer` was called with, by the Herdr stories below. */
const answered: Array<Record<string, unknown>> = [];

/** Field Laptop's terminal on a question or a permission prompt, and a host that keeps each answer. */
const blockedOn = (blocked: unknown): Record<string, ToolHandler> => ({
  "host:dashboard/herdr_agents": () => ({
    structuredContent: {
      local: "server",
      machines: [{ name: "server", state: "connected" }],
      terminals: [
        {
          address: "server/t8",
          agent: "claude-code",
          state: "live",
          status: "blocked",
          space: "Field Laptop",
          tab: "1",
          blocked,
        },
      ],
    },
  }),
  "host:dashboard/herdr_answer": (args) => {
    answered.push(args ?? {});
    return { structuredContent: { answered: true } };
  },
});

/** The Herdr ask open in Beam, with these tools. */
const openHerdr = (tools: Record<string, ToolHandler>) => () => (
  <StoryConsole
    section="beam"
    tools={tools}
    open={(state) => state.beam.setSelected("ask:herdr:server/t8")}
  >
    {(state) =>
      state.beam.row ? (
        <BeamDetailSection state={state} row={state.beam.row} />
      ) : (
        <p>Answer closed.</p>
      )
    }
  </StoryConsole>
);

/** A call of two questions open in Beam: the shared answer form sends both answers in one `herdr_answer`, and the ask closes. */
export const TerminalQuestions: Story = {
  name: "Terminal Questions",
  render: openHerdr(blockedOn(sampleWaitingCallDetail)),
  play: async ({ canvasElement }) => {
    answered.length = 0;
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("radio", { name: /^South yard/ }),
    );
    await userEvent.click(canvas.getByRole("checkbox", { name: /^Gate 3/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(await canvas.findByText("Answer closed.")).toBeVisible();
    await expect(answered).toEqual([
      {
        address: "server/t8",
        question: sampleWaitingCallDetail.question,
        answers: [
          { question: sampleWaitingCallDetail.question, picks: ["South yard"] },
          {
            question: sampleWaitingCallDetail.questions[1]!.question,
            picks: ["Gate 3"],
          },
        ],
      },
    ]);
  },
};

/** A permission prompt open in Beam: its real rows, and a row sent by its label. */
export const TerminalPermission: Story = {
  name: "Terminal Permission",
  render: openHerdr(blockedOn(samplePermissionPrompt)),
  play: async ({ canvasElement }) => {
    answered.length = 0;
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("radio", { name: "Yes" }));
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(await canvas.findByText("Answer closed.")).toBeVisible();
    await expect(answered).toEqual([
      {
        address: "server/t8",
        question: samplePermissionPrompt.message,
        choice: "Yes",
      },
    ]);
  },
};
