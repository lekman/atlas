import { sampleTerminalAddress, sampleTerminalScreen } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { worklistItems } from "../../sidebar/stories/worklist";
import { AgentFacts } from "../AgentFacts";
import { AgentPlan } from "../AgentPlan";
import { AgentSession } from "../AgentSession";
import type { AgentView } from "../agent-view";
import { fieldAgent, STORY_NOW, systemName } from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { AgentWorkspace } from ".";

/** The parts of the page, drawn from the stories' invented agent. */
const parts = {
  session: (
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
  args: { name: fieldAgent.name, view: "session", onView: fn(), ...parts },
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

/** Session first: the terminal in the main column, the facts on the right. Plan switches the main column. */
export const Session: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const view = canvas.getByRole("group", { name: "View" });
    const session = within(view).getByRole("button", { name: "Session" });
    await expect(session).toHaveAttribute("aria-pressed", "true");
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
    const [view, setView] = useState<AgentView>("session");
    return (
      <ConsoleComponentFrame width={1100}>
        <AgentWorkspace
          {...args}
          view={view}
          onView={setView}
          session={
            <AgentSession
              agentName={fieldAgent.name}
              address={sampleTerminalAddress}
              screen={{ text: longScreen, state: "live" }}
              shown={view === "session"}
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
      within(view).getByRole("button", { name: "Session" }),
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
