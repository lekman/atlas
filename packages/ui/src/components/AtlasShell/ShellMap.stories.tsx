import { sampleDataset } from "@atlas/fixtures";
import { defaultSoundSettings, worlds, type WorldId } from "@atlas/worlds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef } from "react";
import { expect, fn, within } from "storybook/test";

import { worldStyle } from "../../theme";
import { useAtlasMap } from "../../useAtlasMap";
import { storyLighting, storyWorld } from "../../stories/WorldFrame";
import { ShellMap } from "./ShellMap";
import type { AtlasMode } from "./types";

/** The map in a shell of its own, on the sample dataset. */
function MapInAShell(props: {
  world: WorldId;
  mode: AtlasMode;
  lighting: "day" | "night";
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const world = worlds[props.world];
  const map = useAtlasMap({
    dataset: sampleDataset,
    world,
    sound: defaultSoundSettings,
  });
  return (
    <div
      className="atlas"
      data-world={props.world}
      data-mode={props.mode}
      data-lighting={props.lighting}
      style={{ ...worldStyle(world, props.lighting), height: "100vh" }}
      ref={shellRef}
    >
      <ShellMap
        map={map}
        world={world}
        lighting={props.lighting}
        view={{
          mode: props.mode,
          setMode: fn(),
          saved: {},
          selected: null,
          detailsOpen: false,
          setDetailsOpen: fn(),
          focus: null,
          zoom: null,
          setZoom: fn(),
          camera: null,
          setCamera: fn(),
          select: fn(),
          deselect: fn(),
        }}
        shellRef={shellRef}
        isPhone={false}
        onTap={fn()}
      />
    </div>
  );
}

const meta = {
  title: "Components/Atlas Shell Parts/Map",
  component: MapInAShell,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: { world: "astronomer", mode: "full", lighting: "day" },
  render: (args, { globals }) => (
    <MapInAShell
      {...args}
      world={storyWorld(globals)}
      lighting={storyLighting(globals)}
    />
  ),
} satisfies Meta<typeof MapInAShell>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The full map, labelled for a screen reader with its systems and agents. */
export const Full: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("img", { name: /map: 4 .* 15 /i }),
    ).toBeInTheDocument();
  },
};

/** The small map of the sidebar pane. */
export const Compact: Story = { args: { mode: "compact" } };
