import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { STORY_NOW } from "../stories/agents";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { IntentionButton } from "./IntentionButton";

const meta = {
  title: "Components/Console/Missions Day Strip/Intention Button",
  tags: ["autodocs"],
  component: IntentionButton,
  args: { request: null, now: STORY_NOW, onAsk: fn() },
  render: (args) => (
    <ConsoleComponentFrame>
      <IntentionButton {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof IntentionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Nothing asked yet: pressing the button asks Commander. */
export const Ready: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: "Set today's intention",
      }),
    );
    await expect(args.onAsk).toHaveBeenCalled();
  },
};

/** While Commander has the request, the button gives way to a line saying what comes next. */
export const Asked: Story = {
  args: {
    request: {
      state: "received",
      summary: "",
      updatedAt: STORY_NOW.toISOString(),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Asked Commander",
    );
  },
};

/** A request that failed says why and offers the button again. */
export const Failed: Story = {
  args: {
    request: { state: "failed", summary: "Commander did not answer." },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Commander did not answer.",
    );
    await expect(
      canvas.getByRole("button", { name: "Set today's intention" }),
    ).toBeVisible();
  },
};

/** Commander has answered and the stand-up is on its way: its word shows, and the button stays away. */
export const Answered: Story = {
  args: {
    request: {
      state: "answered",
      summary: "Commander has your intention and is confirming the stand-up.",
      updatedAt: STORY_NOW.toISOString(),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "confirming the stand-up",
    );
  },
};

/** A request with no word for over 30 minutes offers to ask again beside its line. */
export const GoneQuiet: Story = {
  name: "Gone Quiet",
  args: {
    request: {
      state: "received",
      summary: "",
      updatedAt: new Date(STORY_NOW.getTime() - 45 * 60000).toISOString(),
    },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Ask again" }),
    ).toBeVisible();
  },
};
