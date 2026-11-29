import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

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
