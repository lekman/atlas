import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { BeamSection } from "./BeamSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Beam Section",
  tags: ["autodocs"],
  component: BeamSection,
  args: fromConsole,
  argTypes: consoleArgTypes,
  render: () => (
    <StoryConsole section="beam">
      {(state) => (
        <>
          <BeamSection state={state} />
          <p>Open ask: {state.beam.row?.item.ask ?? "none"}</p>
        </>
      )}
    </StoryConsole>
  ),
} satisfies Meta<typeof BeamSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The asks waiting on the operator, and the Herdr terminal paused on a question among them. */
export const Asks: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(/Which day suits the Kestrel depot review/),
    ).toBeVisible();
    await expect(await canvas.findByText(/Which queue first/)).toBeVisible();
    // An Atlas question whose session has ended stays here; only the Map's Beams leaves it out.
    await expect(
      await canvas.findByText(/Should the lab notes move/),
    ).toBeVisible();
  },
};

/** Picking an ask opens it in the console's state. */
export const OpenAsk: Story = {
  name: "Open an Ask",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByText(/Which queue first/));
    await expect(
      await canvas.findByText("Open ask: Which queue first?"),
    ).toBeVisible();
  },
};
