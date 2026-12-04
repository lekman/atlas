import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { ReadyAnswers } from "./ReadyAnswers.view";

const meta = {
  title: "Star Map/Ready Answers",
  component: ReadyAnswers,
  tags: ["autodocs"],
  args: {
    options: ["Page tonight", "Wait until morning"],
    draft: "",
    onChoose: fn(),
    onSend: fn(),
  },
  decorators: [
    (Story) => (
      <StoryTheme height={80}>
        <div style={{ padding: 12 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof ReadyAnswers>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Choosing an answer fills the box and sends nothing. */
export const Choose: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Page tonight" }));
    await expect(args.onChoose).toHaveBeenCalledWith("Page tonight");
    await expect(args.onSend).not.toHaveBeenCalled();
  },
};

/** A double click chooses and sends at once. */
export const DoubleClick: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.dblClick(
      canvas.getByRole("button", { name: "Wait until morning" }),
    );
    await expect(args.onSend).toHaveBeenCalledWith("Wait until morning");
  },
};

/** The chosen answer shows pressed. */
export const Chosen: Story = {
  args: { draft: "Page tonight" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Page tonight" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};
