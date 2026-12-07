import { sampleDataset } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { expect, userEvent, waitFor } from "storybook/test";

import { STORY_DAY } from "../../stories/storyDay";
import { STORY_STATS } from "../../stories/storyStats";
import { THEME } from "../../stories/StoryTheme";
import { MapStats } from "./MapStats.view";

const stand = {
  position: "absolute",
  top: 12,
  width: 300,
  height: 180,
  border: "1px dashed var(--line)",
} as const;

/** The settings the stories start from: Show stats on, the galaxy in view. */
const galaxy = { showStats: true, scope: null };

/** A map of the given size, with two stand-ins for the Fleet panel and the controls, which the cards keep clear of. */
function StandIns({
  width,
  height,
  ...args
}: ComponentProps<typeof MapStats> & { width: number; height: number }) {
  return (
    <div style={{ ...THEME, position: "relative", width, height }}>
      <section
        aria-label="Fleet"
        className="starmap-panel-roster"
        style={{ ...stand, left: 12 }}
      />
      <section
        aria-label="Controls"
        className="starmap-panel-controls"
        style={{ ...stand, right: 12 }}
      />
      <MapStats {...args} />
    </div>
  );
}

const meta = {
  title: "Star Map/Map Stats",
  component: MapStats,
  tags: ["autodocs"],
  args: { stats: STORY_STATS, settings: galaxy, names: sampleDataset.clients },
  render: (args) => <StandIns {...args} width={1000} height={420} />,
} satisfies Meta<typeof MapStats>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The galaxy view: the pilot card alone at the top centre, clear of both top panels on a wide map; Details opens it in place. */
export const Galaxy: Story = {
  play: async ({ canvas }) => {
    const pilot = canvas.getByRole("region", { name: "Your progress" });
    await waitFor(() => expect(pilot).toBeVisible());
    const fleet = canvas.getByRole("region", { name: "Fleet" });
    const controls = canvas.getByRole("region", { name: "Controls" });
    await expect(pilot.getBoundingClientRect().left).toBeGreaterThan(
      fleet.getBoundingClientRect().right,
    );
    await expect(pilot.getBoundingClientRect().right).toBeLessThan(
      controls.getBoundingClientRect().left,
    );
    await expect(canvas.queryByRole("region", { name: /stats$/ })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Details" }));
    await expect(canvas.getByText("This week")).toBeVisible();
  },
};

/** Scoped to Halcyon Labs: its card sits under the pilot card, named from the map's own data. */
export const ScopedToSystem: Story = {
  args: { settings: { ...galaxy, scope: "halcyon" } },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas.getByRole("region", { name: "Halcyon Labs stats" }),
      ).toBeVisible(),
    );
  },
};

/** A system with no stats of its own shows no card, never a row of zeros it was not sent. */
export const SystemWithoutStats: Story = {
  args: { settings: { ...galaxy, scope: "meridian" } },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas.getByRole("region", { name: "Your progress" }),
      ).toBeVisible(),
    );
    await expect(canvas.queryByRole("region", { name: /stats$/ })).toBeNull();
  },
};

/** Show stats off: nothing shows, though the stats are there. */
export const Hidden: Story = {
  args: { settings: { ...galaxy, showStats: false, scope: "halcyon" } },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("region", { name: "Your progress" }),
    ).toBeNull();
  },
};

/** A short map: the cards stay at the top centre, inside the map, and scroll, so the system card's last row can be reached. */
export const ShortMap: Story = {
  args: { settings: { ...galaxy, scope: "halcyon" } },
  render: (args) => <StandIns {...args} width={640} height={300} />,
  play: async ({ canvas, canvasElement }) => {
    const pilot = canvas.getByRole("region", { name: "Your progress" });
    await waitFor(() => expect(pilot).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Details" }));
    const column = canvasElement.querySelector<HTMLElement>(".starmap-stats")!;
    const map = column.parentElement!;
    await expect(column.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      map.getBoundingClientRect().bottom,
    );
    await expect(column.scrollHeight).toBeGreaterThan(column.clientHeight);
    const system = canvas.getByRole("region", { name: "Halcyon Labs stats" });
    const last = system.lastElementChild as HTMLElement;
    await expect(last).toHaveTextContent("This week");
    column.scrollTop = column.scrollHeight;
    await waitFor(() =>
      expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        column.getBoundingClientRect().bottom + 1,
      ),
    );
  },
};

/** No stats from the server: nothing shows, and nothing breaks. */
export const NoStats: Story = {
  args: { stats: null },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("region", { name: "Your progress" }),
    ).toBeNull();
  },
};

/** With today's day report: its buttons sit under the pilot card, and Today opens the order with each task's state from the map's open tasks. */
export const WithDay: Story = {
  args: { day: STORY_DAY, dataset: sampleDataset },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Today" }));
    await expect(
      canvas.getByRole("region", { name: "Today's order" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Stand-up" }),
    ).toBeVisible();
  },
};

/** A day with no stats: the day report's buttons show alone. */
export const DayWithoutStats: Story = {
  args: { stats: null, day: STORY_DAY },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("region", { name: "Your progress" }),
    ).toBeNull();
    await expect(
      canvas.getByRole("group", { name: "Day report" }),
    ).toBeVisible();
  },
};
