// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import "@atlas/ui/console/fonts";

import { ConsoleApp } from "./ConsoleApp";
import { STORY_NOW, storyConfig, storyRuntime } from "./stories/story-runtime";

const meta = {
  title: "Pages/Console App",
  tags: ["autodocs"],
  component: ConsoleApp,
  parameters: { layout: "fullscreen" },
  args: { config: storyConfig, now: STORY_NOW, section: "missions" },
  argTypes: { runtime: { control: false }, config: { control: false } },
} satisfies Meta<typeof ConsoleApp>;

export default meta;
type Story = StoryObj<typeof meta>;

// Each story has a runtime of its own, so one story's changes never reach another.

/** The whole console on invented data, opened on Missions; a task opens beside the list. */
export const Missions: Story = {
  args: { runtime: storyRuntime() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [task] = await canvas.findAllByRole("button", {
      name: /Draft the lab rota/,
    });
    await userEvent.click(task!);
    await expect(
      await canvas.findByRole("group", { name: "Task actions" }),
    ).toBeVisible();
  },
};

/** The console opened on Agents, with Herdr's terminals joined to Atlas's agents. */
export const Agents: Story = {
  args: { runtime: storyRuntime(), section: "agents" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Ops Desk")).toBeVisible();
  },
};

/** The console at a set size, as on a laptop or a phone. */
const sized = (width: number, height: number) =>
  function Sized(args: Parameters<typeof ConsoleApp>[0]) {
    return (
      <div data-frame style={{ width, height }}>
        <ConsoleApp {...args} />
      </div>
    );
  };

/** Opens Field Laptop from the Agents list, and gives the parts of its page. */
const openFieldLaptop = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const [row] = await canvas.findAllByRole("button", { name: /^Field Laptop/ });
  await userEvent.click(row!);
  const heading = await canvas.findByRole("heading", { name: "Field Laptop" });
  const box = await canvas.findByRole("textbox", {
    name: "A message for Field Laptop",
  });
  return { canvas, heading, box };
};

/**
 * An agent open on a laptop, 1440 by 900: one header row with the name,
 * the Terminal and Plan switch and the terminal's line; the screen fills
 * the main column with the box pinned under it; the metadata column's
 * hairline runs the pane's whole height; and the page does not scroll.
 */
export const AgentPageLaptop: Story = {
  name: "Agent Page, Laptop",
  args: { runtime: storyRuntime(), section: "agents" },
  render: sized(1440, 900),
  play: async ({ canvasElement }) => {
    const { canvas, heading, box } = await openFieldLaptop(canvasElement);
    const terminal = canvas.getByRole("button", { name: "Terminal" });
    await expect(terminal).toHaveAttribute("aria-pressed", "true");
    const head = heading.closest("header")!;
    await expect(head).toContainElement(terminal);
    await expect(await within(head).findByRole("status")).toHaveTextContent(
      "Live",
    );
    await expect(
      await canvas.findByRole("log", {
        name: "Conversation with Field Laptop",
      }),
    ).toBeVisible();
    const pane = canvas.getByRole("region", { name: "Detail" });
    await expect(pane.scrollHeight).toBeLessThanOrEqual(pane.clientHeight + 1);
    const paneBox = pane.getBoundingClientRect();
    await expect(box.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      paneBox.bottom,
    );
    const aside = canvas.getByRole("complementary", {
      name: "About Field Laptop",
    });
    const asideBox = aside.getBoundingClientRect();
    await expect(Math.round(asideBox.top)).toBe(Math.round(paneBox.top));
    await expect(Math.round(asideBox.bottom)).toBe(Math.round(paneBox.bottom));
  },
};

/** The same agent on a phone, 402 by 874: the metadata follows the terminal, and the box is on the first screen. */
export const AgentPagePhone: Story = {
  name: "Agent Page, Phone",
  args: { runtime: storyRuntime(), section: "agents" },
  render: sized(402, 874),
  play: async ({ canvasElement }) => {
    const { canvas, box } = await openFieldLaptop(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Terminal" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      await canvas.findByRole("log", {
        name: "Conversation with Field Laptop",
      }),
    ).toBeVisible();
    const frame = canvasElement.querySelector("[data-frame]")!;
    await expect(box.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      frame.getBoundingClientRect().bottom,
    );
    // The controls beside the box are touch targets: 44 px at least.
    for (const name of ["Slash commands", "Attach files", "Send"]) {
      const control = canvas.getByRole("button", { name });
      await expect(
        control.getBoundingClientRect().height,
      ).toBeGreaterThanOrEqual(44);
    }
  },
};

/** Moves to a section from the rail, as the reader does. */
const goTo = async (canvasElement: HTMLElement, section: RegExp) => {
  const rail = within(
    within(canvasElement).getByRole("navigation", { name: "Sections" }),
  );
  await userEvent.click(rail.getByRole("button", { name: section }));
};

/**
 * Each section keeps its own pick: a task opened in Missions and an agent
 * opened in Agents are both still open after moving between the two, so
 * the reader comes back to what they were reading.
 */
export const SelectionKeptAcrossSections: Story = {
  name: "Selection Kept Across Sections",
  args: { runtime: storyRuntime() },
  render: sized(1440, 900),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [task] = await canvas.findAllByRole("button", {
      name: /Draft the lab rota/,
    });
    await userEvent.click(task!);
    await expect(
      await canvas.findByRole("group", { name: "Task actions" }),
    ).toBeVisible();
    await goTo(canvasElement, /^Agents/);
    await openFieldLaptop(canvasElement);
    await goTo(canvasElement, /^Missions/);
    await expect(
      await canvas.findByRole("group", { name: "Task actions" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("heading", { name: "Draft the lab rota" }),
    ).toBeVisible();
    await goTo(canvasElement, /^Agents/);
    await expect(
      await canvas.findByRole("heading", { name: "Field Laptop" }),
    ).toBeVisible();
  },
};

/**
 * The console after a reload, with a task and an agent this device kept:
 * Agents opens on Field Laptop, and Missions on the task, as when a new
 * version of the artifact loads.
 */
export const SelectionKeptAfterReload: Story = {
  name: "Selection Kept After a Reload",
  args: { runtime: storyRuntime(), section: "agents" },
  render: sized(1440, 900),
  beforeEach: () => {
    localStorage.setItem("atlas-console-agent", "field");
    localStorage.setItem("atlas-console-task", "db:3");
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("heading", { name: "Field Laptop" }),
    ).toBeVisible();
    await goTo(canvasElement, /^Missions/);
    await expect(
      await canvas.findByRole("heading", { name: "Draft the lab rota" }),
    ).toBeVisible();
  },
};

/** A kept agent that is no longer in the list: Agents opens on the list alone, with no error. */
export const KeptAgentGone: Story = {
  name: "Kept Agent Gone",
  args: { runtime: storyRuntime(), section: "agents" },
  render: sized(1440, 900),
  beforeEach: () => {
    localStorage.setItem("atlas-console-agent", "retired-agent");
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Ops Desk")).toBeVisible();
    await expect(
      canvas.queryByRole("heading", { name: "Field Laptop" }),
    ).toBeNull();
    await expect(
      within(canvas.getByRole("region", { name: "Detail" })).getByText(
        "Select an item to see it here.",
      ),
    ).toBeVisible();
  },
};
