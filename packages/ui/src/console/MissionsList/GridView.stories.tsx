import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { worklistItems } from "../../sidebar/stories/worklist";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { TaskRow } from "../TaskRow";
import { GridView } from "./GridView";

const onSelect = fn();

const meta = {
  title: "Components/Console/Missions List/Grid View",
  tags: ["autodocs"],
  component: GridView,
  args: {
    tasks: worklistItems.filter((task) => !task.done),
    row: (task) => (
      <TaskRow key={task.ref ?? task.title} task={task} onSelect={onSelect} />
    ),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <GridView {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof GridView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The open tasks in the four quadrants, then the ungraded ones. */
export const Quadrants: Story = {};

/** Only graded tasks, so there is no Ungraded group. */
export const AllGraded: Story = {
  name: "All Graded",
  args: {
    tasks: worklistItems.filter((task) => !task.done && task.quadrant),
  },
};
