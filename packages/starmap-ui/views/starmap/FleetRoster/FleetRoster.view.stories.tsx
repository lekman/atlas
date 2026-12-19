// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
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

/** Grouped by status: a heading in the world's words over each status's ships, the ones that need the reader first. */
export const Grouped: Story = {
  args: { grouped: true },
  play: async ({ canvas, args }) => {
    const headings = canvas.getAllByRole("heading", { level: 3 });
    await expect(headings[0]).toHaveTextContent(args.rows[0]!.word);
    const first = canvas.getByRole("list", { name: args.rows[0]!.word });
    await expect(first).toBeVisible();
    for (const h of headings)
      await expect(h.getBoundingClientRect().height).toBe(20);
  },
};

/** Every ship left out by Hide docked (idle) ships: the roster says how many are hidden. */
export const AllHidden: Story = {
  args: { rows: [], hidden: 4 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No ships to show; 4 hidden.")).toBeVisible();
  },
};

/** A large fleet grouped: the list grows by the headings above the first five ships, so exactly five ships show before it scrolls. */
export const LargeFleetGrouped: Story = {
  args: {
    grouped: true,
    rows: Roster.rows(sampleDataset, words).flatMap((row) => [
      row,
      { ...row, id: `${row.id}-again`, name: `${row.name} again` },
    ]),
  },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Ships" });
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    const bottom = list.getBoundingClientRect().bottom;
    const follows = canvas.getAllByRole("button", { name: /^Follow / });
    const rowOf = (i: number) =>
      follows[i]!.closest("li")!.getBoundingClientRect();
    await expect(rowOf(4).bottom).toBeLessThanOrEqual(bottom + 1);
    await expect(rowOf(5).top).toBeGreaterThanOrEqual(bottom - 1);
  },
};

/** The reader moved the camera, so a line above the list says it is held there, and Camera on auto hands it back. */
export const CameraHeld: Story = {
  args: { held: true, onAuto: fn() },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Camera held where you moved it.",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Camera on auto" }),
    );
    await expect(args.onAuto).toHaveBeenCalledTimes(1);
  },
};
