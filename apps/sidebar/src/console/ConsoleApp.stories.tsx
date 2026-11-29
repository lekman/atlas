import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import "@atlas/ui/console/fonts";

import { ConsoleApp } from "./ConsoleApp";
import { ConsoleStorage } from "./console-storage";
import { STORY_NOW, storyConfig, storyRuntime } from "./stories/story-runtime";

const meta = {
  title: "Pages/Console App",
  tags: ["autodocs"],
  component: ConsoleApp,
  parameters: { layout: "fullscreen" },
  args: { config: storyConfig, now: STORY_NOW, section: "missions" },
  argTypes: { runtime: { control: false }, config: { control: false } },
  // Every story starts with no system picked, whatever an earlier story kept.
  beforeEach: () => {
    globalThis.localStorage?.removeItem(ConsoleStorage.SCOPE);
  },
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
