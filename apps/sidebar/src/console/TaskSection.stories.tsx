import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";
import { TaskSection } from "./TaskSection";

const meta = {
  title: "Components/Console App/Task Section",
  tags: ["autodocs"],
  component: TaskSection,
  args: { ...fromConsole, task: undefined as never },
  argTypes: { ...consoleArgTypes, task: { control: false } },
  render: () => (
    <StoryConsole
      section="missions"
      open={(state) => state.missions.setSelected("db:1")}
    >
      {(state) =>
        state.missions.task ? (
          <TaskSection state={state} task={state.missions.task} />
        ) : (
          <p>Reading the worklist…</p>
        )
      }
    </StoryConsole>
  ),
} satisfies Meta<typeof TaskSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A task claimed by an agent Atlas knows: its details page, its actions, and a way to the agent. */
export const ClaimedTask: Story = {
  name: "Claimed Task",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("group", { name: "Task actions" }),
    ).toBeVisible();
    await expect(await canvas.findByText(/Ops Desk/)).toBeVisible();
  },
};
