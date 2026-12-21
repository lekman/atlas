import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";

import { MissionsPaneSwitch } from "../MissionsPaneSwitch";
import { RadarTicketBoard } from "../RadarTicketBoard";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyTickets } from "../stories/radar-day";
import { MissionsAside } from ".";

const meta = {
  title: "Components/Console/Missions Aside",
  tags: ["autodocs"],
  component: MissionsAside,
  args: {
    scopeName: null,
    onScope: fn(),
    top: <MissionsPaneSwitch pane="tickets" onPane={fn()} finance />,
    children: (
      <RadarTicketBoard
        tickets={storyTickets}
        clientName={(c) => c}
        planning={() => null}
        onPlan={fn()}
        onOpenTask={fn()}
      />
    ),
  },
  render: (args) => (
    <ConsoleComponentFrame width={720}>
      <MissionsAside {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsAside>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The tickets in place of the task list, under the same heading and switch. */
export const Tickets: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("heading", { name: /Missions/ }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Tickets" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};
