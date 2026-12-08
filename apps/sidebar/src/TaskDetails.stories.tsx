import {
  SidebarFrame,
  type WaitingItem,
  type WorkItem,
} from "@atlas/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, spyOn, userEvent, within } from "storybook/test";

import {
  STORY_NOW,
  storyConfig,
  storyRuntime,
} from "./console/stories/story-runtime";
import { stubActions, stubCommander } from "./console/tests/stubs";
import { TaskDetails } from "./TaskDetails";
import type { Planning } from "./usePlanning";

const item: WorkItem = {
  ref: "db:1",
  title: "Move the depot alerts to the new queue",
  customer: "kestrel",
  band: "today",
  day: "2026-10-19",
  key: "KF-12",
  quadrant: "Q1-do-now",
  value: "high",
  effort: "M",
  details: "Kestrel/Depot alerts.md",
};

const ask: WaitingItem = {
  kind: "task",
  ref: "db:1",
  customer: "kestrel",
  title: item.title,
  ask: "Move the alerts tonight or tomorrow?",
  options: [{ label: "Tonight" }, { label: "Tomorrow" }],
};

/** Planning that records each assessment it is asked to save. */
function stubPlanning(
  assessNote: Planning["assessNote"] = null,
): Planning & { assessed: string[] } {
  const assessed: string[] = [];
  return {
    assessed,
    moveMany: async () => undefined,
    grade: async () => undefined,
    assess: async (task, change) =>
      void assessed.push(`${task.ref} ${JSON.stringify(change)}`),
    busy: false,
    note: null,
    clearNote: () => undefined,
    triageNote: null,
    assessNote,
  };
}

const meta = {
  title: "Sidebar/Details/Task Details",
  component: TaskDetails,
  tags: ["autodocs"],
  decorators: [
    (Story, { globals }) => (
      <div style={{ maxWidth: 420 }}>
        <SidebarFrame theme={globals.lighting === "night" ? "dark" : "light"}>
          <Story />
        </SidebarFrame>
      </div>
    ),
  ],
  args: {
    runtime: storyRuntime(),
    config: storyConfig,
    item,
    clientName: "Kestrel Freight",
    now: STORY_NOW,
    commander: stubCommander(),
    actions: stubActions(),
    planning: stubPlanning(),
    waiting: [],
    detailsIndex: {},
  },
} satisfies Meta<typeof TaskDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A planned task: its details page and its actions. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("group", { name: "Item actions" }),
    ).toBeVisible();
    await expect(
      await canvas.findByRole("heading", { name: "Depot alerts" }),
    ).toBeVisible();
  },
};

const assessing = stubPlanning();

/** The quadrant badge opens the form, and Save hands the change to planning. */
export const Assess: Story = {
  args: { planning: assessing },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByTitle("Change value, effort and due date"),
    );
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Effort" }),
      "L",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(assessing.assessed).toContain('db:1 {"effort":"L"}');
  },
};

const failing: Planning = {
  ...stubPlanning(),
  assess: async () => {
    throw Object.assign(new Error("db:1 was not saved"), {
      code: "server_unavailable",
    });
  },
};

/** An assessment that fails where planning does not catch it is logged by its code. */
export const AssessFails: Story = {
  name: "Assess Fails",
  args: { planning: failing },
  play: async ({ canvasElement }) => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByTitle("Change value, effort and due date"),
    );
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Effort" }),
      "L",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(warn).toHaveBeenCalledWith(
      "assess: the change was not saved",
      "server_unavailable",
    );
    warn.mockRestore();
  },
};

/** What the last assessment said shows in place of the form. */
export const Assessed: Story = {
  args: {
    planning: stubPlanning({ ref: "db:1", text: "Saved. Still do now." }),
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Saved. Still do now."),
    ).toBeVisible();
  },
};

/** The task's own ask, answered through Commander. */
export const WithAsk: Story = {
  name: "With Ask",
  args: { waiting: [ask] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("Move the alerts tonight or tomorrow?"),
    ).toBeVisible();
  },
};
