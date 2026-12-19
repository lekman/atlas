// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { MissionsSection } from "./MissionsSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Missions Section",
  tags: ["autodocs"],
  component: MissionsSection,
  args: fromConsole,
  argTypes: consoleArgTypes,
  render: () => (
    <StoryConsole section="missions">
      {(state) => (
        <>
          <MissionsSection state={state} />
          <p>Open task: {state.missions.task?.title ?? "none"}</p>
        </>
      )}
    </StoryConsole>
  ),
} satisfies Meta<typeof MissionsSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Today's worklist across the invented clients, read from the dashboard host. */
export const Today: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [task] = await canvas.findAllByRole("button", {
      name: /Move the depot alerts/,
    });
    await expect(task).toBeVisible();
  },
};

/** Picking a task opens it: the section hands its key to the console's state. */
export const OpenTask: Story = {
  name: "Open a Task",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [task] = await canvas.findAllByRole("button", {
      name: /Renew the yard lease/,
    });
    await userEvent.click(task!);
    await expect(
      await canvas.findByText("Open task: Renew the yard lease"),
    ).toBeVisible();
  },
};
