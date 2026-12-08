import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { BeamAnswers } from "./beam-answers";
import { BeamPart } from "./BeamPart";

const meta = {
  title: "Components/Console/Beam/Part",
  tags: ["autodocs"],
  component: BeamPart,
  args: {
    part: {
      question: "Which day suits the depot review?",
      header: "Day",
      options: [
        { label: "Monday", description: "Both depots open", recommended: true },
        { label: "Friday" },
      ],
    },
    index: 0,
    count: 2,
    name: "part-0",
    disabled: false,
    choice: undefined,
    words: "",
    onChoice: fn(),
    onWords: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <BeamPart {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof BeamPart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The part's options, the recommended one marked; a pick is reported by its label. */
export const Unanswered: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("1 of 2 · Day")).toBeVisible();
    await userEvent.click(canvas.getByRole("radio", { name: /^Friday/ }));
    await expect(args.onChoice).toHaveBeenCalledWith("Friday");
  },
};

/** Other chosen: a box for the reader's own words. */
export const OwnWords: Story = {
  name: "Own Words",
  args: { choice: BeamAnswers.OTHER, words: "Next week" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("textbox", { name: "Your words for part 1" }),
    ).toHaveValue("Next week");
  },
};
