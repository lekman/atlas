import { parseMarkdown, splitFrontMatter } from "@atlas/core/markdown";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";

import { detailsItem, detailsPage } from "../../sidebar/stories/details";
import { STORY_NOW } from "../../sidebar/stories/examples";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { DetailPage } from "./DetailPage.view";

const meta = {
  title: "Components/Console/Task Detail Parts/Details Page",
  tags: ["autodocs"],
  component: DetailPage,
  args: {
    task: detailsItem,
    details: { state: "ready", page: detailsPage },
    blocks: parseMarkdown(splitFrontMatter(detailsPage.md).body),
    now: STORY_NOW,
    onPlan: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={402} layout="single">
      <DetailPage {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof DetailPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On a phone the page opens at its start, with Read more. */
export const Phone: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Read more" }),
    ).toBeVisible();
  },
};

/** On a full page the whole page shows, and Read more is not offered. */
export const FullPage: Story = {
  name: "Full Page",
  render: (args) => (
    <ConsoleComponentFrame width={700} layout="wide">
      <DetailPage {...args} />
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Test plan")).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Read more" }),
    ).toBeNull();
  },
};

/** No page yet: Plan asks Commander for one. */
export const NoPage: Story = {
  name: "No Page",
  args: { details: { state: "none" }, blocks: [] },
};
