import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { BeamOptions } from "./BeamOptions.view";

const meta = {
  title: "Star Map/Beams Options",
  component: BeamOptions,
  tags: ["autodocs"],
  args: { clearAfter: 24, onClearAfter: fn() },
  decorators: [
    (Story) => (
      <StoryTheme height={200}>
        <div style={{ padding: 12, display: "flex", justifyContent: "end" }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof BeamOptions>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The "…" button opens the three age limits with 24 hours picked; a pick reports the new limit. */
export const ClearAfter: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Beams options" }),
    );
    await expect(
      canvas.getByRole("group", { name: "Clear beams older than" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("menuitemradio", { name: "24 hours" }),
    ).toHaveAttribute("aria-checked", "true");
    await userEvent.click(canvas.getByRole("menuitemradio", { name: "Never" }));
    await expect(args.onClearAfter).toHaveBeenCalledWith(null);
    await userEvent.click(
      canvas.getByRole("menuitemradio", { name: "6 hours" }),
    );
    await expect(args.onClearAfter).toHaveBeenCalledWith(6);
  },
};

/** Never picked: nothing ages out, and the menu shows it. By keyboard, Escape closes it and returns focus. */
export const Never: Story = {
  args: { clearAfter: null },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Beams options" });
    button.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(
        canvas.getByRole("menuitemradio", { name: "6 hours" }),
      ).toHaveFocus(),
    );
    await expect(
      canvas.getByRole("menuitemradio", { name: "Never" }),
    ).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("menu")).toBeNull();
    await expect(button).toHaveFocus();
  },
};
