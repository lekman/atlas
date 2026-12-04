import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { MapPill } from "./MapPill.view";

const meta = {
  title: "Star Map/Map Pill",
  component: MapPill,
  tags: ["autodocs"],
  args: {
    label: "Legend",
    place: { bottom: 12, right: 12 },
    still: true,
    onOpen: fn(),
  },
  decorators: [
    (Story) => (
      <StoryTheme height={120}>
        <Story />
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof MapPill>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A quiet pill: a tag in the panel's corner that opens it again. */
export const Quiet: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show Legend" }));
    await expect(args.onOpen).toHaveBeenCalled();
  },
};

/** Calling: a count and an amber ring while something waits on the reader, still under reduced motion. */
export const Calling: Story = {
  args: {
    label: "Beams",
    place: { bottom: 12, left: "50%", translate: "-50% 0" },
    count: 4,
    call: "#ffb340",
    counted: "waiting on you",
    live: "open comms is on",
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", {
        name: /^Show Beams\s*,\s*4 waiting on you\s*,\s*open comms is on$/,
      }),
    ).toHaveTextContent("4");
  },
};

/** Calling with motion allowed: the ring pulses outwards. */
export const Pulsing: Story = {
  args: { ...Calling.args, still: false },
};
