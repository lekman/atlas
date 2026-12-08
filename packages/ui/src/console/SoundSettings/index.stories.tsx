import { defaultSoundSettings } from "@atlas/worlds/looks";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import "../console.css";
import "../fonts";
import { SoundSettings } from ".";

const meta = {
  title: "Components/Console/Sound Settings",
  tags: ["autodocs"],
  component: SoundSettings,
  args: { sound: defaultSoundSettings, onSound: fn(), onPreview: fn() },
  render: (args) => (
    <div className="atlas-console" style={{ width: 380, padding: 16 }}>
      <SoundSettings {...args} />
    </div>
  ),
} satisfies Meta<typeof SoundSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sound as it starts: off, as every world keeps it until asked. */
export const Default: Story = {};

/** Turning sound on reports the whole settings with sound on. */
export const TurnSoundOn: Story = {
  name: "Turn Sound On",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("switch", { name: "Sound on" }));
    await expect(args.onSound).toHaveBeenCalledWith({
      ...defaultSoundSettings,
      enabled: true,
    });
  },
};
