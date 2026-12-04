import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { LogSection } from "./LogSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Log Section",
  tags: ["autodocs"],
  component: LogSection,
  args: fromConsole,
  argTypes: consoleArgTypes,
  render: () => (
    <StoryConsole section="log">
      {(state) => <LogSection state={state} />}
    </StoryConsole>
  ),
} satisfies Meta<typeof LogSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Four weeks of finished tasks from the dashboard host, by day. */
export const FinishedTasks: Story = {
  name: "Finished Tasks",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("Send the October depot report"),
    ).toBeVisible();
  },
};
