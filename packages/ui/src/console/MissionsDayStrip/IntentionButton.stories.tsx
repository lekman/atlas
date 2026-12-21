import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { IntentionButton } from "./IntentionButton";

const meta = {
  title: "Components/Console/Missions Day Strip/Intention Button",
  tags: ["autodocs"],
  component: IntentionButton,
  args: { request: null, error: null, onAsk: fn() },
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
  args: { request: { state: "received", summary: "" } },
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
