// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { sampleDataset } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { Roster } from "../roster";
import { FleetRow } from "./FleetRow.view";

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
const row = Roster.rows(sampleDataset, words)[0]!;

const meta = {
  title: "Star Map/Fleet Row",
  component: FleetRow,
  tags: ["autodocs"],
  args: { row, palette, followed: false, onFollow: fn() },
  decorators: [
    (Story) => (
      <StoryTheme height={80}>
        <ul style={{ listStyle: "none", margin: 0, padding: 12, width: 300 }}>
          <Story />
        </ul>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof FleetRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One ship with its status in the world's words; Follow reports the ship to follow. */
export const Ship: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText(row.name)).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: `Follow ${row.name}` }),
    );
    await expect(args.onFollow).toHaveBeenCalledWith(row.id);
  },
};

/** A ship that named itself: the agent's name leads, and the ship's name opens the status line, as the map's captions use it. */
export const NamedShip: Story = {
  name: "Named Ship",
  args: { row: { ...row, ship: "Measure Twice, Merge Once" } },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText(row.name)).toBeVisible();
    await expect(
      canvas.getByText(
        `Measure Twice, Merge Once · ${row.word} · ${row.system}`,
      ),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: `Follow ${row.name}` }),
    );
    await expect(args.onFollow).toHaveBeenCalledWith(row.id);
  },
};

/** The ship the camera follows: pressing Following again lets the camera roam. */
export const Followed: Story = {
  args: { followed: true },
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Stop following ${row.name}` }),
    );
    await expect(args.onFollow).toHaveBeenCalledWith(null);
  },
};

/** With Open agent, as on the Map: it reports the ship whose agent opens in Agents, on Terminal. */
export const OpenAgent: Story = {
  name: "Open Agent",
  args: { onOpen: fn() },
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: `Open agent ${row.name}` }),
    );
    await expect(args.onOpen).toHaveBeenCalledWith(row.id);
  },
};
