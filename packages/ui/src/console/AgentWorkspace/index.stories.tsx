import { sampleTerminalAddress, sampleTerminalScreen } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { worklistItems } from "../../sidebar/stories/worklist";
import { AgentFacts } from "../AgentFacts";
import { AgentPlan } from "../AgentPlan";
import { AgentSession } from "../AgentSession";
import { SessionState } from "../AgentSession/SessionState";
import type { AgentView } from "../agent-view";
import { fieldAgent, STORY_NOW, systemName } from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentWorkspace } from ".";

/** The parts of the page, drawn from the stories' invented agent. */
const parts = {
  terminal: (
    <AgentSession
      agentName={fieldAgent.name}
      address={sampleTerminalAddress}
      screen={{ text: sampleTerminalScreen, state: "live" }}
      onSend={fn()}
    />
  ),
  plan: (
    <AgentPlan
      agent={fieldAgent}
      taskFor={(ref) => worklistItems.find((t) => t.ref === ref) ?? null}
    />
  ),
  aside: (
    <AgentFacts agent={fieldAgent} systemName={systemName} now={STORY_NOW} />
  ),
};

const meta = {
  title: "Components/Console/Agent Workspace",
  tags: ["autodocs"],
  component: AgentWorkspace,
  args: {
    name: fieldAgent.name,
    view: "terminal",
    onView: fn(),
    ...parts,
    status: <SessionState address={sampleTerminalAddress} state="live" />,
  },
  render: function Render(args) {
    const [view, setView] = useState<AgentView>(args.view);
    return (
      <ConsoleComponentFrame width={1100}>
        <AgentWorkspace
          {...args}
          view={view}
          onView={(next) => {
            args.onView(next);
            setView(next);
          }}
        />
      </ConsoleComponentFrame>
    );
  },
} satisfies Meta<typeof AgentWorkspace>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Terminal first: one header row with the name, the switch and the terminal's line; the facts on the right. Plan switches the main column. */
export const Terminal: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const view = canvas.getByRole("group", { name: "View" });
    const terminal = within(view).getByRole("button", { name: "Terminal" });
    await expect(terminal).toHaveAttribute("aria-pressed", "true");
    await expect(
      canvas.getByRole("heading", { name: "Field Laptop" }).closest("header"),
    ).toContainElement(canvas.getByText("Live"));
    await expect(
      canvas.getByRole("region", { name: "Terminal screen of Field Laptop" }),
    ).toBeVisible();
    await userEvent.click(within(view).getByRole("button", { name: "Plan" }));
    await expect(args.onView).toHaveBeenCalledWith("plan");
    await expect(canvas.getByText("Holding pattern · To do")).toBeVisible();
  },
};

/** A screen long enough to scroll, so the reader can scroll up from its end. */
const longScreen = Array.from({ length: 4 }, () => sampleTerminalScreen).join(
  "\n",
);

/**
 * Scrolled up to read, then a look at Plan and back: Session is at the
 * end of its screen again and follows new output, as its `shown` prop says.
 */
export const BackToTheEnd: Story = {
  name: "Back to the End",
  render: function Render(args) {
    const [view, setView] = useState<AgentView>("terminal");
    return (
      <ConsoleComponentFrame width={1100}>
        <AgentWorkspace
          {...args}
          view={view}
          onView={setView}
          terminal={
            <AgentSession
              agentName={fieldAgent.name}
              address={sampleTerminalAddress}
              screen={{ text: longScreen, state: "live" }}
              shown={view === "terminal"}
              onSend={fn()}
            />
          }
        />
      </ConsoleComponentFrame>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const screen = canvas.getByRole("region", {
      name: "Terminal screen of Field Laptop",
    });
    const fromEnd = () =>
      screen.scrollHeight - screen.scrollTop - screen.clientHeight;
    await waitFor(() => expect(fromEnd()).toBeLessThanOrEqual(1));
    screen.scrollTop = 0;
    screen.dispatchEvent(new Event("scroll"));
    await expect(fromEnd()).toBeGreaterThan(100);
    const view = canvas.getByRole("group", { name: "View" });
    await userEvent.click(within(view).getByRole("button", { name: "Plan" }));
    await userEvent.click(
      within(view).getByRole("button", { name: "Terminal" }),
    );
    await waitFor(() => expect(fromEnd()).toBeLessThanOrEqual(1));
  },
};

/** Plan: what it is doing, its holding pattern, and its tasks. */
export const Plan: Story = { args: { view: "plan" } };

/** On a phone the metadata follows the view, one column. */
export const Phone: Story = {
  render: (args) => (
    <ConsoleComponentFrame>
      <AgentWorkspace {...args} />
    </ConsoleComponentFrame>
  ),
};
