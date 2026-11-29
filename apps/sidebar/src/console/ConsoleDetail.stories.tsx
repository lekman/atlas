import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleDetail } from "./ConsoleDetail";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Console Detail",
  tags: ["autodocs"],
  component: ConsoleDetail,
  args: fromConsole,
  argTypes: consoleArgTypes,
} satisfies Meta<typeof ConsoleDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The task open in Missions, chosen because nothing else is open there. */
export const Task: Story = {
  render: () => (
    <StoryConsole
      section="missions"
      open={(state) => state.missions.setSelected("db:3")}
    >
      {(state) => <ConsoleDetail state={state} />}
    </StoryConsole>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("group", { name: "Task actions" }),
    ).toBeVisible();
    await expect(canvas.getByText("Draft the lab rota")).toBeVisible();
  },
};

/** The ask open in Beam: a Herdr terminal paused on a question. */
export const HerdrAsk: Story = {
  name: "Herdr Ask",
  render: () => (
    <StoryConsole
      section="beam"
      open={(state) => state.beam.setSelected("ask:herdr:laptop/t2")}
    >
      {(state) => <ConsoleDetail state={state} />}
    </StoryConsole>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/Which queue first/)).toBeVisible();
  },
};
