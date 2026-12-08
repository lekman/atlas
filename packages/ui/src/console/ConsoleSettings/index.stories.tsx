import { defaultSoundSettings } from "@atlas/worlds/looks";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";

import "../console.css";
import "../fonts";
import { ConsoleSettings } from ".";
import { railSections } from "../sections";

const meta = {
  title: "Components/Console/Console Settings",
  tags: ["autodocs"],
  component: ConsoleSettings,
  args: {
    sound: defaultSoundSettings,
    onSound: fn(),
    onPreview: fn(),
    sync: { text: "Live", title: "The worklist is live." },
    railSide: "bottom",
    onRailSide: fn(),
    railOrder: railSections,
    onRailOrder: fn(),
    focusRing: "keyboard",
    onFocusRing: fn(),
  },
  render: (args) => (
    <div className="atlas-console" style={{ width: 400, padding: 16 }}>
      <ConsoleSettings {...args} />
    </div>
  ),
} satisfies Meta<typeof ConsoleSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The whole settings screen: the menu with its order, then sound. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("list", { name: "Menu order" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("switch", { name: "Sound on" }),
    ).toBeVisible();
  },
};

/** Without a menu edge, as in a page with no menu, only the sound settings show. */
export const SoundOnly: Story = {
  args: {
    railSide: undefined,
    onRailSide: undefined,
    railOrder: undefined,
    onRailOrder: undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByRole("heading", { name: "Menu" }),
    ).not.toBeInTheDocument();
  },
};
