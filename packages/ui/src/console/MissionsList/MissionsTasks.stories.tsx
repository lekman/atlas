import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { exampleClients } from "../../sidebar/stories/examples";
import { worklistItems } from "../../sidebar/stories/worklist";
import { groupBySystem } from "../missions";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { TaskRow } from "../TaskRow";
import { MissionsTasks } from "./MissionsTasks";

const onSelect = fn();
const open = worklistItems.filter((task) => !task.done);

const meta = {
  title: "Components/Console/Missions List/Tasks",
  tags: ["autodocs"],
  component: MissionsTasks,
  args: {
    range: "today",
    view: "list",
    inRange: worklistItems.length,
    tasks: open,
    groups: groupBySystem(open),
    folded: new Set(),
    systemName: (key: string) =>
      exampleClients.find((client) => client.key === key)?.name ?? key,
    row: (task) => (
      <TaskRow key={task.ref ?? task.title} task={task} onSelect={onSelect} />
    ),
    onFold: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <MissionsTasks {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsTasks>;

export default meta;
type Story = StoryObj<typeof meta>;

/** By system, with a note on how many the filter hides. */
export const List: Story = {};

/** The same tasks in the grid. */
export const Grid: Story = { args: { view: "grid" } };

/** The search and the filter hide every task. */
export const NoMatch: Story = {
  name: "No Match",
  args: { tasks: [], groups: [] },
};

/** The range holds no task at all. */
export const NothingInRange: Story = {
  name: "Nothing in Range",
  args: { range: "tomorrow", inRange: 0, tasks: [], groups: [] },
};
