// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { sampleDataset } from "@atlas/fixtures";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { StoryTheme } from "../../stories/StoryTheme";
import { MapControls } from "./MapControls.view";

const meta = {
  title: "Star Map/Map Controls",
  component: MapControls,
  tags: ["autodocs"],
  args: {
    view: "3d",
    detail: "medium",
    pace: 1,
    reading: { fps: 60, slowest: 17, width: 2560, height: 1440, ratio: 2 },
    scope: null,
    systems: sampleDataset.clients.map((c) => ({ id: c.id, name: c.name })),
    onView: fn(),
    onDetail: fn(),
    onPace: fn(),
    onScope: fn(),
  },
  decorators: [
    (Story) => (
      <StoryTheme height={240}>
        <div style={{ padding: 12, width: 300 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof MapControls>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every control with plain words: the view, the systems, the detail and the pace each report the reader's choice. */
export const Choices: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Chart view" }));
    await expect(args.onView).toHaveBeenCalledWith("chart");
    await userEvent.click(canvas.getByRole("button", { name: "Low" }));
    await expect(args.onDetail).toHaveBeenCalledWith("low");
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Systems the camera shows" }),
      args.systems![0]!.id,
    );
    await expect(args.onScope).toHaveBeenCalledWith(args.systems![0]!.id);
    await expect(
      canvas.getByRole("status", { name: "Drawing speed" }),
    ).toHaveTextContent("60 fps, slowest 17 ms, 2560 × 1440 at 2×");
  },
};

/** As the console's Settings shows them: the view, detail and pace, with no systems choice and no drawing line. */
export const InSettings: Story = {
  args: { onScope: undefined, reading: undefined },
  play: async ({ canvas, args }) => {
    await expect(canvas.queryByRole("combobox")).toBeNull();
    await expect(
      canvas.queryByRole("status", { name: "Drawing speed" }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "High" }));
    await expect(args.onDetail).toHaveBeenCalledWith("high");
    await expect(canvas.getByRole("slider", { name: /Pace/ })).toBeVisible();
  },
};
