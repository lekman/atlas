import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleList } from "./ConsoleList";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Console List",
  tags: ["autodocs"],
  component: ConsoleList,
  args: fromConsole,
  argTypes: consoleArgTypes,
} satisfies Meta<typeof ConsoleList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Shields, which the list draws itself: the host, the relay and each integration. */
export const Shields: Story = {
  render: () => (
    <StoryConsole section="shields">
      {(state) => <ConsoleList state={state} />}
    </StoryConsole>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("button", { name: /mac-mini/ }),
    ).toBeVisible();
    await expect(
      await canvas.findByRole("button", { name: /Task database/ }),
    ).toBeVisible();
  },
};

/** Another section's list, drawn by its own part: here the Log. */
export const Log: Story = {
  render: () => (
    <StoryConsole section="log">
      {(state) => <ConsoleList state={state} />}
    </StoryConsole>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("Send the October depot report"),
    ).toBeVisible();
  },
};
