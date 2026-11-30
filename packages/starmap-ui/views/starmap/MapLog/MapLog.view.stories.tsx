import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { MapLog } from "./MapLog.view";

const meta = {
  title: "Star Map/Map Log",
  component: MapLog,
  tags: ["autodocs"],
  args: {
    lines: [
      {
        key: "1",
        time: "09:40",
        who: "Ledger → Depot",
        text: "Invoices drafted; ready for your review",
        kind: "beam",
      },
      {
        key: "2",
        time: "09:41",
        who: "github",
        text: "Checks passed on the pull request for the billing export",
        kind: "outside",
      },
      {
        key: "3",
        time: "09:42",
        who: "Depot",
        text: "Needs a decision on the replay order before it can carry on with the queue",
        kind: "ship",
      },
    ],
  },
  decorators: [
    (Story) => (
      <StoryTheme height={200}>
        <div style={{ padding: 12, width: 300 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof MapLog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Three lines: a message, an outside event and a ship's change, the time in its own column. */
export const Lines: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("list", { name: "Recent messages and events" }),
    ).toBeVisible();
    await expect(canvas.getByText("Ledger → Depot")).toBeVisible();
  },
};

/** Before any message: one plain line. */
export const Empty: Story = {
  args: { lines: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No messages yet.")).toBeVisible();
  },
};
