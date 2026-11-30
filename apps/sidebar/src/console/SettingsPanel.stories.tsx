import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { SettingsPanel } from "./SettingsPanel";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Settings Panel",
  tags: ["autodocs"],
  component: SettingsPanel,
  args: fromConsole,
  argTypes: consoleArgTypes,
  render: () => (
    <StoryConsole section="missions">
      {(state) => <SettingsPanel state={state} />}
    </StoryConsole>
  ),
} satisfies Meta<typeof SettingsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The console's settings with the worklist's last sync, as the frame shows them. */
export const Settings: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/^Worklist: /)).toBeVisible();
    await expect(canvas.getByText("Menu position")).toBeInTheDocument();
  },
};

/** The Map group below the console's own: a change is kept where the Map reads it when it opens again. */
export const MapGroup: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = await canvas.findByRole("group", { name: "Map" });
    await expect(group).toBeVisible();
    const grouping = within(group).getByRole("switch", {
      name: "Group fleet by status",
    });
    const was = (grouping as HTMLInputElement).checked;
    await userEvent.click(grouping);
    await expect(grouping).toHaveProperty("checked", !was);
    const kept = JSON.parse(
      localStorage.getItem("atlas-starmap-settings") ?? "{}",
    ) as { groupByStatus?: boolean };
    await expect(kept.groupByStatus).toBe(!was);
    await userEvent.click(grouping);
  },
};
