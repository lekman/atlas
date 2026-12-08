import { worlds } from "@atlas/worlds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import {
  storyLighting,
  storyWorld,
  WorldFrame,
} from "../../stories/WorldFrame";
import { ShellBar } from "./ShellBar";
import { allControls } from "./types";

const meta = {
  title: "Components/Atlas Shell Parts/Bar",
  component: ShellBar,
  tags: ["autodocs"],
  args: {
    world: worlds.astronomer,
    controls: allControls,
    popover: null,
    soundOn: false,
    mode: "compact",
    onToggle: fn(),
    onSound: fn(),
    onExpand: fn(),
  },
  render: (args, { globals }) => (
    <WorldFrame
      world={storyWorld(globals)}
      lighting={storyLighting(globals)}
      width={520}
    >
      <ShellBar {...args} world={worlds[storyWorld(globals)]} />
    </WorldFrame>
  ),
} satisfies Meta<typeof ShellBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every button, compact, with sound off. A press on the key reports it. */
export const EveryButton: Story = {
  name: "Every Button",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Key" }));
    await expect(args.onToggle).toHaveBeenCalledWith("key");
    await expect(
      canvas.getByRole("button", { name: "Expand" }),
    ).toBeInTheDocument();
  },
};

/** The full view with sound on and the settings open: the cog reads as expanded. */
export const FullWithSettingsOpen: Story = {
  name: "Full with Settings Open",
  args: { mode: "full", soundOn: true, popover: "settings" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Settings" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("button", { name: "Sound" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(
      canvas.getByRole("button", { name: "Collapse" }),
    ).toBeInTheDocument();
  },
};

/** The web app's bar: only Sound and the cog. */
export const SoundAndSettingsOnly: Story = {
  name: "Sound and Settings Only",
  args: { controls: ["sound", "settings"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("button")).toHaveLength(2);
  },
};
