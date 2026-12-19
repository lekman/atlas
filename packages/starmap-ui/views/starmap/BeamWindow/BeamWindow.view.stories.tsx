// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import {
  STORY_BEAMS,
  STORY_NOW,
  STORY_WAITING,
} from "../../stories/storyBeams";
import { StoryTheme } from "../../stories/StoryTheme";
import { BeamWindow } from "./BeamWindow.view";

const meta = {
  title: "Star Map/Beam Window",
  component: BeamWindow,
  tags: ["autodocs"],
  args: {
    beam: STORY_BEAMS[0]!,
    waiting: STORY_WAITING,
    now: STORY_NOW,
    bottom: 12,
    width: "min(460px, calc(100% - 24px))",
    onClose: fn(),
    children: null,
  },
  decorators: [
    (Story) => (
      <StoryTheme height={360}>
        <Story />
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof BeamWindow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A holding beam: the question with its one web address as a link, and the holding pattern's steps. Its X closes the window. */
export const Holding: Story = {
  play: async ({ canvas, args }) => {
    await expect(
      canvas.getByRole("link", { name: "https://example.com/runbook" }),
    ).toHaveAttribute("rel", "noopener noreferrer");
    await expect(canvas.getByText("Name who answers the pager")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Close beam details" }),
    );
    await expect(args.onClose).toHaveBeenCalled();
  },
};

/** An aside: the agent keeps working, so the edge is quiet. */
export const Aside: Story = {
  args: { beam: STORY_BEAMS[1]! },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Still working")).toBeVisible();
  },
};

/** Agent text that looks like markup or a script address stays plain text. */
export const PlainText: Story = {
  args: {
    beam: {
      ...STORY_BEAMS[1]!,
      question: "Run <b>this</b>? javascript:alert(1) is not a link",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(
      canvas.getByText("Run <b>this</b>? javascript:alert(1) is not a link"),
    ).toBeVisible();
  },
};
