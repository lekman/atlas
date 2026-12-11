import { Settings, type StarMapSettings } from "@atlas/starmap";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MapSettings } from ".";

/** Holds the settings as the console does, so each change shows. */
function Held({ onChange }: { onChange(next: StarMapSettings): void }) {
  const [settings, setSettings] = useState(Settings.defaults);
  return (
    <MapSettings
      settings={settings}
      onChange={(next) => {
        setSettings(next);
        onChange(next);
      }}
    />
  );
}

const meta = {
  title: "Components/Console/Map Settings",
  tags: ["autodocs"],
  component: MapSettings,
  args: { settings: Settings.defaults(), onChange: fn() },
  render: (args) => (
    <ConsoleComponentFrame width={480}>
      <Held onChange={args.onChange} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MapSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The Map group: the Star Map's view, detail and pace, the Fleet panel's two switches and Show stats, each reported as whole settings. */
export const Choices: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole("group", { name: "Map" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Chart view" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ view: "chart" }),
    );
    await userEvent.click(
      canvas.getByRole("switch", { name: "Group fleet by status" }),
    );
    await userEvent.click(
      canvas.getByRole("switch", { name: "Hide docked (idle) ships" }),
    );
    await expect(
      canvas.getByRole("switch", { name: "Show stats" }),
    ).toBeChecked();
    await userEvent.click(canvas.getByRole("switch", { name: "Show stats" }));
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        view: "chart",
        groupByStatus: true,
        hideIdle: true,
        showStats: false,
      }),
    );
    await expect(
      canvas.getByRole("button", { name: "Chart view" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

/** How old a beam may get before the Beams panel leaves it out: 24 hours unless picked, and Never keeps every beam. */
export const ClearBeamsOlderThan: Story = {
  play: async ({ canvas, args }) => {
    const age = canvas.getByRole("combobox", {
      name: "Clear beams older than",
    });
    await expect(age).toHaveDisplayValue("24 hours");
    await userEvent.selectOptions(age, "6 hours");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ clearBeamsAfter: 6 }),
    );
    await userEvent.selectOptions(age, "Never");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ clearBeamsAfter: null }),
    );
    await expect(age).toHaveDisplayValue("Never");
  },
};

/** How long a message between two agents stays on the map as a tight beam: 5 minutes unless picked. */
export const MessageBeamTime: Story = {
  play: async ({ canvas, args }) => {
    const time = canvas.getByRole("combobox", {
      name: "Show messages between agents for",
    });
    await expect(time).toHaveDisplayValue("5 minutes");
    await userEvent.selectOptions(time, "15 minutes");
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ messageBeamMinutes: 15 }),
    );
  },
};
