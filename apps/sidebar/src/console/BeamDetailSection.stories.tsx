import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { BeamDetailSection } from "./BeamDetailSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Beam Detail Section",
  tags: ["autodocs"],
  component: BeamDetailSection,
  args: { ...fromConsole, row: undefined as never },
  argTypes: { ...consoleArgTypes, row: { control: false } },
  render: () => (
    <StoryConsole
      section="beam"
      open={(state) => state.beam.setSelected("ask:question:q1")}
    >
      {(state) =>
        state.beam.row ? (
          <BeamDetailSection state={state} row={state.beam.row} />
        ) : (
          <p>Answer sent, or still reading the asks.</p>
        )
      }
    </StoryConsole>
  ),
} satisfies Meta<typeof BeamDetailSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A question from Commander with its choices, the recommended one first. */
export const Question: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(/Which day suits the Kestrel depot review/),
    ).toBeVisible();
  },
};

/** Answering sends the choice to Commander, and the ask closes once Commander has it. */
export const Answer: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("radio", { name: /Thursday/ }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(
      await canvas.findByText("Answer sent, or still reading the asks."),
    ).toBeVisible();
  },
};
