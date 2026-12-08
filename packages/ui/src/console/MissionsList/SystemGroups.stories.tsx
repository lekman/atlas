import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { exampleClients } from "../../sidebar/stories/examples";
import { worklistItems } from "../../sidebar/stories/worklist";
import { groupBySystem } from "../missions";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { TaskRow } from "../TaskRow";
import { SystemGroups } from "./SystemGroups";

const onSelect = fn();

const meta = {
  title: "Components/Console/Missions List/System Groups",
  tags: ["autodocs"],
  component: SystemGroups,
  args: {
    groups: groupBySystem(worklistItems.filter((task) => !task.done)),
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
      <SystemGroups {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof SystemGroups>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every group open; a heading folds its group. */
export const Open: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /Kestrel Freight/ }),
    );
    await expect(args.onFold).toHaveBeenCalledWith(new Set(["kestrel"]));
  },
};

/** One group folded: its heading and count stay. */
export const OneFolded: Story = {
  name: "One Folded",
  args: { folded: new Set(["kestrel"]) },
};
