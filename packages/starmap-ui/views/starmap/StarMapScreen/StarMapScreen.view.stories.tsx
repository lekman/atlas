// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { sampleDataset } from "@atlas/fixtures";
import type { StarMapSettings } from "@atlas/starmap";
import { MemorySettingsStore, NoopScene } from "@atlas/starmap-scene";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import {
  STORY_BEAMS,
  STORY_NOW,
  STORY_OLD_BEAM,
} from "../../stories/storyBeams";
import { STORY_STATS } from "../../stories/storyStats";
import { StoryTheme } from "../../stories/StoryTheme";
import type { BeamFeed } from "../beams";
import { StarMapSettingsStore } from "../designs";
import { StarMapScenes } from "../scenes";
import { BrowserSettingsStore } from "../store";
import { StarMapScreen } from "./StarMapScreen.view";

const palette = {
  running: "#5dffa0",
  watching: "#59c8ff",
  waiting: "#ffb340",
  blocked: "#ff4f64",
  error: "#ff4f64",
  idle: "#7d8aa3",
} as const;
const statusNames = {
  running: "underway",
  watching: "scanning",
  waiting: "hailing you",
  blocked: "adrift",
  error: "hull fault",
  idle: "docked",
} as const;
/** The settings each story starts from; every run puts them back, so reruns do not depend on earlier clicks. */
const fresh: StarMapSettings = {
  view: "3d",
  camera: "auto",
  pinned: null,
  scope: null,
  detail: "medium",
  pace: 1,
  collapsed: [],
  designs: {},
  carrierAgents: [],
  groupByStatus: false,
  hideIdle: false,
  openComms: false,
  showStats: true,
  clearBeamsAfter: 24,
  messageBeamMinutes: 5,
  clearedBeams: [],
};
const store = new MemorySettingsStore(fresh);
const kept = new MemorySettingsStore({ ...fresh, openComms: true });
const throwing = () => {
  throw new Error("blocked");
};
/** The browser's store over storage that throws on every call, as a private window can. */
const blocked = new BrowserSettingsStore(() => ({
  getItem: throwing,
  setItem: throwing,
}));

const meta = {
  title: "Star Map/Star Map Screen",
  component: StarMapScreen,
  tags: ["autodocs"],
  args: {
    dataset: sampleDataset,
    palette,
    statusNames,
    scope: null,
    systems: sampleDataset.clients.map((c) => ({ id: c.id, name: c.name })),
    onScope: fn(),
    onOpenAgent: fn(),
  },
  beforeEach: () => {
    store.save(structuredClone(fresh) as never);
  },
  decorators: [
    (Story, { parameters }) => (
      <StarMapScenes.Provider value={() => new NoopScene()}>
        <StarMapSettingsStore.Provider value={store}>
          <StoryTheme
            width={parameters.mapWidth ?? 640}
            height={parameters.mapHeight ?? 640}
          >
            <Story />
          </StoryTheme>
        </StarMapSettingsStore.Provider>
      </StarMapScenes.Provider>
    ),
  ],
} satisfies Meta<typeof StarMapScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The map with the fleet, the controls and the legend; a choice is kept in the store. */
export const Panels: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("region", { name: "Fleet" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Chart view" }));
    await waitFor(() =>
      expect((store.load() as { view: string }).view).toBe("chart"),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Hide Legend" }));
    await expect(
      canvas.getByRole("button", { name: "Show Legend" }),
    ).toBeVisible();
  },
};

/** Open agent in the fleet roster reports the ship, so the console opens its agent in Agents. */
export const OpenAgent: Story = {
  name: "Open Agent",
  play: async ({ canvas, args }) => {
    const [open] = canvas.getAllByRole("button", { name: /^Open agent / });
    await userEvent.click(open!);
    await expect(args.onOpenAgent).toHaveBeenCalledTimes(1);
  },
};

/** A click on the map opens nothing and follows nothing: the Fleet panel does that. */
export const AClickOnTheMapOpensNothing: Story = {
  name: "A Click on the Map Opens Nothing",
  play: async ({ canvas, args }) => {
    const picture = canvas.getByRole("img", { name: /Star map/ });
    await userEvent.click(picture);
    await userEvent.dblClick(picture);
    await expect(args.onOpenAgent).not.toHaveBeenCalled();
    await expect((store.load() as StarMapSettings).pinned).toBeNull();
  },
};

/**
 * A mouse drag on the map while the director has the camera holds the
 * camera where the reader left it, and the Fleet panel says so. Camera on
 * auto hands the camera back in one step, and the line goes; a second drag
 * holds it again, and following a ship hands it back too. Chart view ends
 * a hold, so the line shows only in 3D view.
 */
export const MovingTheViewHoldsTheCamera: Story = {
  play: async ({ canvas }) => {
    const picture = canvas.getByRole("img", { name: /Star map/ });
    const box = picture.getBoundingClientRect();
    const fire = (type: string, x: number) =>
      picture.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          pointerType: "mouse",
          button: 0,
          buttons: type === "pointerup" ? 0 : 1,
          clientX: box.left + x,
          clientY: box.top + 200,
          bubbles: true,
          cancelable: true,
        }),
      );
    const drag = async () => {
      fire("pointerdown", 200);
      for (let x = 210; x <= 260; x += 10) {
        fire("pointermove", x);
        await new Promise((done) => requestAnimationFrame(() => done(null)));
      }
      fire("pointerup", 260);
    };
    const fleet = within(canvas.getByRole("region", { name: "Fleet" }));
    await expect(fleet.queryByRole("status")).toBeNull();
    await drag();
    await waitFor(() =>
      expect(fleet.getByRole("status")).toHaveTextContent(
        "Camera held where you moved it.",
      ),
    );
    await expect((store.load() as StarMapSettings).camera).toBe("free");
    await userEvent.click(
      fleet.getByRole("button", { name: "Camera on auto" }),
    );
    await waitFor(() =>
      expect((store.load() as StarMapSettings).camera).toBe("auto"),
    );
    await expect(fleet.queryByRole("status")).toBeNull();
    await drag();
    await waitFor(() =>
      expect((store.load() as StarMapSettings).camera).toBe("free"),
    );
    const [follow] = fleet.getAllByRole("button", { name: /^Follow / });
    await userEvent.click(follow!);
    await waitFor(() =>
      expect((store.load() as StarMapSettings).camera).toBe("pinned"),
    );
    await expect(fleet.queryByRole("status")).toBeNull();
    await userEvent.click(
      fleet.getAllByRole("button", { name: /^Stop following / })[0]!,
    );
    await drag();
    await waitFor(() =>
      expect((store.load() as StarMapSettings).camera).toBe("free"),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Chart view" }));
    await waitFor(() =>
      expect(store.load()).toMatchObject({ view: "chart", camera: "auto" }),
    );
    await expect(fleet.queryByRole("status")).toBeNull();
  },
};

/** Storage that throws on every call: the screen opens on the defaults and works. */
export const BlockedStorage: Story = {
  decorators: [
    (Story) => (
      <StarMapSettingsStore.Provider value={blocked}>
        <Story />
      </StarMapSettingsStore.Provider>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "3D view" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

/** The invented beams with answers that always go out, as the stories with beams hand the screen. */
const storyFeed: BeamFeed = {
  beams: STORY_BEAMS,
  now: STORY_NOW,
  pending: null,
  failed: null,
  onSend: fn(async () => true),
  onCopy: fn(async () => true),
};

/** With beams waiting: the Beams pill at bottom centre counts them, collapsed until the reader opens it. */
export const WithBeams: Story = {
  args: { beams: storyFeed },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: /^Show Beams\s*,\s*3 waiting on you$/,
      }),
    );
    await waitFor(() =>
      expect(canvas.getByRole("region", { name: "Beams" })).toBeVisible(),
    );
  },
};

/** The Fleet panel's "…" beside its close button: grouping puts status headings over the ships, hiding takes docked ships off the roster, and both are kept. */
export const FleetOptions: Story = {
  play: async ({ canvas }) => {
    const fleet = within(canvas.getByRole("region", { name: "Fleet" }));
    const idle = sampleDataset.agents.filter(
      (a) => !a.parentId && a.status === "idle",
    );
    await expect(idle.length).toBeGreaterThan(0);
    await userEvent.click(fleet.getByRole("button", { name: "Fleet options" }));
    await userEvent.click(
      canvas.getByRole("menuitemcheckbox", { name: "Group by status" }),
    );
    await expect(
      fleet.getByRole("heading", { name: /^docked \(\d+\)$/ }),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("menuitemcheckbox", {
        name: "Hide docked (idle) ships",
      }),
    );
    await expect(fleet.queryByRole("heading", { name: /^docked/ })).toBeNull();
    await expect(fleet.queryByText(idle[0]!.name)).toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("menu")).toBeNull();
    await waitFor(() =>
      expect(store.load()).toMatchObject({
        groupByStatus: true,
        hideIdle: true,
      }),
    );
  },
};

/** Open comms is kept: ticked once, it is saved, and a screen opened later starts with it on and the oldest beam open. */
export const OpenCommsKept: Story = {
  args: { ...WithBeams.args },
  // Each mount starts from saved settings with Open comms on, whatever the last play left.
  beforeEach: () => kept.save({ ...fresh, openComms: true }),
  decorators: [
    (Story) => (
      <StarMapSettingsStore.Provider value={kept}>
        <Story />
      </StarMapSettingsStore.Provider>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("region", { name: "Beam details" }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /^Show Beams/ }));
    const comms = await canvas.findByRole("checkbox", { name: "Open comms" });
    await expect(comms).toBeChecked();
    await userEvent.click(comms);
    await expect(kept.load()).toMatchObject({ openComms: false });
  },
};

/** With stats: the pilot card at the top centre of the map; on this narrow map the open panels draw over its edges. */
export const WithStats: Story = {
  args: { stats: STORY_STATS },
  play: async ({ canvas, canvasElement }) => {
    const pilot = canvas.getByRole("region", { name: "Your progress" });
    await waitFor(() => expect(pilot).toBeVisible());
    const map = canvasElement.querySelector(".starmap-stats")!.parentElement!;
    const box = pilot.getBoundingClientRect();
    const ground = map.getBoundingClientRect();
    await expect(
      Math.abs(box.left + box.width / 2 - (ground.left + ground.width / 2)),
    ).toBeLessThan(1);
    await expect(box.top - ground.top).toBe(12);
    await expect(canvas.queryByRole("region", { name: /stats$/ })).toBeNull();
  },
};

/**
 * Opens and closes Controls, the Fleet panel, the legend and Beams, and
 * checks after each press, and again once the panel has finished moving,
 * that the stats cards have not moved.
 */
const statsStayPut: Story["play"] = async ({ canvas, canvasElement }) => {
  const pilot = canvas.getByRole("region", { name: "Your progress" });
  await waitFor(() => expect(pilot).toBeVisible());
  const map = canvasElement.querySelector(".starmap-stats")!.parentElement!;
  // Measured from the map's corner, so a click that scrolls the page does not count as a move.
  const where = () => {
    const box = pilot.getBoundingClientRect();
    const ground = map.getBoundingClientRect();
    return {
      left: box.left - ground.left,
      top: box.top - ground.top,
      width: box.width,
    };
  };
  const start = where();
  const presses = [
    /^Hide Controls$/,
    /^Show Controls/,
    /^Hide Fleet$/,
    /^Show Fleet/,
    /^Hide Legend$/,
    /^Show Legend/,
    /^Show Beams/,
  ];
  for (const name of presses) {
    await userEvent.click(canvas.getByRole("button", { name }));
    await expect(where()).toEqual(start);
    await new Promise((settled) => setTimeout(settled, 400));
    await expect(where()).toEqual(start);
  }
};

/** On a laptop: the stats cards keep their place at the top centre while Controls, the Fleet panel, the legend and Beams open and close around them. */
export const StatsStayPutOnALaptop: Story = {
  args: { stats: STORY_STATS, beams: storyFeed },
  parameters: { mapWidth: 1280, mapHeight: 720 },
  play: statsStayPut,
};

/** On a phone: the same presses, and the cards still do not move; an open panel draws over them instead. */
export const StatsStayPutOnAPhone: Story = {
  args: { stats: STORY_STATS, beams: storyFeed },
  parameters: { mapWidth: 390, mapHeight: 700 },
  play: statsStayPut,
};

/** Scoped to one system: its card shows under the pilot card. */
export const WithSystemStats: Story = {
  args: { stats: STORY_STATS, scope: "halcyon" },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas.getByRole("region", { name: "Halcyon Labs stats" }),
      ).toBeVisible(),
    );
  },
};

/** Show stats off in the fleet menu: the cards go, and the choice is kept. */
export const StatsHidden: Story = {
  args: { stats: STORY_STATS },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas.getByRole("region", { name: "Your progress" }),
      ).toBeVisible(),
    );
    const fleet = within(canvas.getByRole("region", { name: "Fleet" }));
    await userEvent.click(fleet.getByRole("button", { name: "Fleet options" }));
    await userEvent.click(
      canvas.getByRole("menuitemcheckbox", { name: "Show stats" }),
    );
    await expect(
      canvas.queryByRole("region", { name: "Your progress" }),
    ).toBeNull();
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(store.load()).toMatchObject({ showStats: false }),
    );
  },
};

/** No stats from the server: no cards, and the rest of the map works as before. */
export const NoStats: Story = {
  args: { stats: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("region", { name: "Fleet" })).toBeVisible();
    await expect(
      canvas.queryByRole("region", { name: "Your progress" }),
    ).toBeNull();
  },
};

/** An old beam among fresh ones: past the 24-hour limit it is left out, and picking Never in the Beams "…" menu brings it back and keeps the choice. */
export const OldBeams: Story = {
  args: {
    beams: {
      ...storyFeed,
      beams: [...STORY_BEAMS, STORY_OLD_BEAM],
      complete: true,
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /^Show Beams\s*,\s*3 waiting/ }),
    );
    const panel = within(await canvas.findByRole("region", { name: "Beams" }));
    await expect(panel.queryByText("Ledger asks")).toBeNull();
    await userEvent.click(panel.getByRole("button", { name: "Beams options" }));
    await userEvent.click(canvas.getByRole("menuitemradio", { name: "Never" }));
    await expect(await panel.findByText("Ledger asks")).toBeInTheDocument();
    await expect(store.load()).toMatchObject({ clearBeamsAfter: null });
  },
};

/** Clear takes one beam off the list without answering it; the choice is kept, and nothing is sent. */
export const ClearBeam: Story = {
  args: {
    beams: { ...storyFeed, complete: true },
  },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Show Beams/ }));
    const panel = within(await canvas.findByRole("region", { name: "Beams" }));
    await userEvent.click(
      panel.getByRole("button", { name: "Clear Depot planner asks" }),
    );
    await waitFor(() =>
      expect(panel.queryByText("Depot planner asks")).toBeNull(),
    );
    await expect(panel.getByText("Release asks")).toBeInTheDocument();
    await expect((store.load() as StarMapSettings).clearedBeams).toHaveLength(
      1,
    );
    await expect(args.beams?.onSend).not.toHaveBeenCalled();
  },
};
