// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { sampleDataset } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { THEME } from "../../stories/StoryTheme";
import { STORY_STATS } from "../../stories/storyStats";
import { MapStats } from "./MapStats.view";

const stand = {
  position: "absolute",
  top: 12,
  width: 300,
  height: 180,
  border: "1px dashed var(--line)",
} as const;

/** The settings the stories start from: Show stats on, the window open, the galaxy in view. */
const galaxy = {
  showStats: true,
  statsWindow: "open",
  scope: null,
} as const;

/** A map of the given size, with stand-ins for the open Fleet and Controls panels, which the window keeps clear of. */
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
        style={{ ...stand, right: 12, maxHeight: "calc(50% - 24px)" }}
      />
      <MapStats {...args} />
    </div>
  );
}

const meta = {
  title: "Star Map/Map Stats",
  component: MapStats,
  tags: ["autodocs"],
  args: {
    stats: STORY_STATS,
    settings: galaxy,
    names: sampleDataset.clients,
    room: { controlsOpen: true, beamsOpen: false },
    onWindow: fn(),
  },
  render: (args) => <StandIns {...args} width={1000} height={420} />,
} satisfies Meta<typeof MapStats>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The window's box and the map's, measured from the same page. */
const boxes = (canvasElement: HTMLElement) => {
  const column = canvasElement.querySelector<HTMLElement>(".starmap-stats")!;
  return {
    column,
    window: column.getBoundingClientRect(),
    map: column.parentElement!.getBoundingClientRect(),
  };
};

/** The galaxy view: the pilot card at the bottom right, below the open Controls panel; Details opens in place and stays on the map. */
export const Galaxy: Story = {
  play: async ({ canvas, canvasElement }) => {
    const pilot = canvas.getByRole("region", { name: "Your progress" });
    await waitFor(() => expect(pilot).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Details" }));
    await expect(canvas.getByText("This week")).toBeVisible();
    const { window, map } = boxes(canvasElement);
    const controls = canvas.getByRole("region", { name: "Controls" });
    await expect(map.right - window.right).toBe(12);
    await expect(map.bottom - window.bottom).toBe(12);
    await expect(window.top).toBeGreaterThanOrEqual(
      controls.getBoundingClientRect().bottom,
    );
    await expect(canvas.queryByRole("region", { name: /stats$/ })).toBeNull();
  },
};

/** The close button collapses the window, and reports the choice so it can be kept. */
export const Hiding: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Hide your progress" }),
    );
    await expect(args.onWindow).toHaveBeenCalledWith(false);
  },
};

/** Collapsed: a pill with the level in the bottom right corner, in the style of the panels' pills; it opens the window again. */
export const Collapsed: Story = {
  args: { settings: { ...galaxy, statsWindow: "collapsed" } },
  play: async ({ canvas, args }) => {
    await expect(
      canvas.queryByRole("region", { name: "Your progress" }),
    ).toBeNull();
    await userEvent.click(
      await canvas.findByRole("button", { name: /Level 7/ }),
    );
    await expect(args.onWindow).toHaveBeenCalledWith(true);
  },
};

/** Left to the map's size, the window starts as its pill on a phone in landscape, the size of the map in Tobias's screenshot. */
export const StartsCollapsedOnAPhone: Story = {
  args: { settings: { ...galaxy, statsWindow: "auto" } },
  render: (args) => <StandIns {...args} width={956} height={410} />,
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", { name: /Level 7/ }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("region", { name: "Your progress" }),
    ).toBeNull();
  },
};

/** Left to the map's size on a laptop, the window starts open. */
export const StartsOpenOnALaptop: Story = {
  args: { settings: { ...galaxy, statsWindow: "auto" } },
  render: (args) => <StandIns {...args} width={1280} height={720} />,
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("region", { name: "Your progress" }),
    ).toBeVisible();
  },
};

/** On a narrow map, open Beams take the bottom, so the window gives way and nothing draws over them. */
export const GivesWayToBeams: Story = {
  args: { room: { controlsOpen: false, beamsOpen: true } },
  render: (args) => <StandIns {...args} width={390} height={600} />,
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("region", { name: "Your progress" }),
    ).toBeNull();
    await expect(canvas.queryByRole("button", { name: /Level/ })).toBeNull();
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

/** A short map under open Controls: the window keeps to the lower half and scrolls, so the system card's last row can be reached. */
export const ShortMap: Story = {
  args: { settings: { ...galaxy, scope: "halcyon" } },
  render: (args) => <StandIns {...args} width={640} height={300} />,
  play: async ({ canvas, canvasElement }) => {
    const pilot = canvas.getByRole("region", { name: "Your progress" });
    await waitFor(() => expect(pilot).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Details" }));
    const { column, window, map } = boxes(canvasElement);
    await expect(window.bottom).toBeLessThanOrEqual(map.bottom);
    await expect(window.top).toBeGreaterThanOrEqual(
      canvas.getByRole("region", { name: "Controls" }).getBoundingClientRect()
        .bottom,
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
