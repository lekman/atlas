import { sampleDataset } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { Roster } from "../roster";
import { FleetRoster } from "./FleetRoster.view";

const palette = {
  running: "#5dffa0",
  watching: "#59c8ff",
  waiting: "#ffb340",
  blocked: "#ff4f64",
  error: "#ff4f64",
  idle: "#7d8aa3",
} as const;
const words = {
  running: "underway",
  watching: "scanning",
  waiting: "hailing you",
  blocked: "adrift",
  error: "hull fault",
  idle: "docked",
} as const;

const meta = {
  title: "Star Map/Fleet Roster",
  component: FleetRoster,
  tags: ["autodocs"],
  args: {
    rows: Roster.rows(sampleDataset, words),
    palette,
    following: null,
    onFollow: fn(),
  },
  decorators: [
    (Story) => (
      <StoryTheme height={420}>
        <div style={{ padding: 12, width: 300 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof FleetRoster>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The invented fleet, the ships that need the reader first; Follow pins the camera to one. */
export const Fleet: Story = {
  play: async ({ canvas, args }) => {
    const [first] = canvas.getAllByRole("button", { name: /^Follow / });
    await userEvent.click(first!);
    await expect(args.onFollow).toHaveBeenCalledWith(args.rows[0]!.id);
  },
};

/** Following one ship: its button says so, and pressing it again lets the camera roam. */
export const Following: Story = {
  args: { following: Roster.rows(sampleDataset, words)[0]!.id },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /^Stop following / }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

/** A fleet of twelve: five ships show, and the rest scroll inside the list. */
export const LargeFleet: Story = {
  args: {
    rows: Array.from({ length: 12 }, (_, i) => {
      const row = Roster.rows(sampleDataset, words)[i % 3]!;
      return { ...row, id: `${row.id}-${i}`, name: `${row.name} ${i + 1}` };
    }),
  },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Ships" });
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    await expect(list.clientHeight).toBeLessThan(200);
  },
};
