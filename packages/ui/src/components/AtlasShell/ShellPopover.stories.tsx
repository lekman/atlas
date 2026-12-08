import { defaultSoundSettings, worldIds, worlds } from "@atlas/worlds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";

import {
  storyLighting,
  storyWorld,
  WorldFrame,
} from "../../stories/WorldFrame";
import { ShellPopover } from "./ShellPopover";

const settings = {
  world: worlds.astronomer,
  worldId: "astronomer",
  offered: worldIds,
  lightingPreference: "automatic",
  setLightingPreference: fn(),
  sound: defaultSoundSettings,
  setSound: fn(),
} as const;

const meta = {
  title: "Components/Atlas Shell Parts/Popover",
  component: ShellPopover,
  tags: ["autodocs"],
  args: {
    popover: "settings",
    settings,
    worldButton: false,
    onWorld: fn(),
    onWorldAndClose: fn(),
    onPreview: fn(),
  },
  render: (args, { globals }) => {
    // The popover and the frame show the world chosen in the toolbar.
    const world = storyWorld(globals);
    return (
      <WorldFrame world={world} lighting={storyLighting(globals)} width={420}>
        {/* The popover sits under the bar, in a shell tall enough to hold it. */}
        <div style={{ position: "relative", height: 960 }}>
          <ShellPopover
            {...args}
            settings={{
              ...args.settings,
              world: worlds[world],
              worldId: world,
            }}
          />
        </div>
      </WorldFrame>
    );
  },
} satisfies Meta<typeof ShellPopover>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The settings with a World section, as when the bar has no world button. */
export const SettingsWithAWorldChoice: Story = {
  name: "Settings with a World Choice",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const settings = canvas.getByRole("dialog", { name: "Settings" });
    await expect(
      within(settings).getByRole("group", { name: "World" }),
    ).toBeInTheDocument();
  },
};

/** The settings alone, when the bar has its own world button. */
export const SettingsOnly: Story = {
  name: "Settings Only",
  args: { worldButton: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const settings = canvas.getByRole("dialog", { name: "Settings" });
    await expect(
      within(settings).queryByRole("group", { name: "World" }),
    ).toBeNull();
  },
};

/** The world button's popover: every world, and the lighting. */
export const WorldPicker: Story = {
  name: "World Picker",
  args: { popover: "world" },
};

/** The key, explaining the map in plain words. */
export const Key: Story = { args: { popover: "key" } };
