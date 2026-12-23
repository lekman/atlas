import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import "@atlas/ui/console/fonts";

import { ConsoleApp } from "./ConsoleApp";
import {
  BACKLOG_STORY,
  backlogConfig,
  backlogTools,
} from "./stories/story-backlog";
import { STORY_NOW, storyRuntime } from "./stories/story-runtime";

const meta = {
  title: "Pages/Console With a Story",
  tags: ["autodocs"],
  component: ConsoleApp,
  parameters: { layout: "fullscreen" },
  args: { config: backlogConfig, now: STORY_NOW, section: "missions" },
  argTypes: { runtime: { control: false }, config: { control: false } },
} satisfies Meta<typeof ConsoleApp>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A used day on all four invented clients, with an open story beside the
 * list: its place in the work breakdown, its acceptance criteria with a
 * test each, and its pull requests, merged, in review and draft. The
 * README's picture of the console comes from this story.
 */
export const OpenStory: Story = {
  name: "Open Story",
  args: { runtime: storyRuntime(backlogTools) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [task] = await canvas.findAllByRole("button", {
      name: new RegExp(BACKLOG_STORY.replace(/[[\]]/g, "\\$&")),
    });
    await userEvent.click(task as HTMLElement);
    await expect(await canvas.findByText(/^AC-2$/)).toBeVisible();
    await expect(
      await canvas.findByText(/Refuse a swap without the training/),
    ).toBeVisible();
  },
};
