import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

import type { RadarArea } from "../radar-day";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { RadarDashboard } from ".";

const panel = (words: string) => <p className="console-radar-quiet">{words}</p>;

const meta = {
  title: "Components/Radar Redesign/Radar Dashboard",
  tags: ["autodocs"],
  component: RadarDashboard,
  args: {
    area: "day",
    onArea: () => undefined,
    day: panel("The Day area."),
    meetings: panel("The Meetings area."),
    tickets: panel("The Tickets area."),
    finance: panel("The Finance area."),
  },
  render: function Render(args) {
    const [area, setArea] = useState<RadarArea>(args.area);
    return (
      <ConsoleComponentFrame width={720}>
        <RadarDashboard {...args} area={area} onArea={setArea} />
      </ConsoleComponentFrame>
    );
  },
} satisfies Meta<typeof RadarDashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The four areas behind tabs; the arrow keys move between them, as the tabs pattern asks. */
export const FourAreas: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("tab", { name: "Meetings" }));
    await expect(canvas.getByText("The Meetings area.")).toBeInTheDocument();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.getByRole("tab", { name: "Day" })).toHaveFocus();
  },
};

/** No finance pack: three tabs, with no empty Finance tab. */
export const WithoutFinance: Story = { args: { finance: null } };
