import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { YES_NO_OPTIONS } from "../../sidebar/waiting/model";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { BeamAnswers } from "./beam-answers";
import { BeamChoices } from "./BeamChoices";

const meta = {
  title: "Components/Console/Beam/Choices",
  tags: ["autodocs"],
  component: BeamChoices,
  args: {
    name: "answer",
    options: YES_NO_OPTIONS,
    choice: null,
    text: "",
    disabled: false,
    onChoice: fn(),
    onText: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <BeamChoices {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof BeamChoices>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The yes and no answers, then Other and the note; a pick is reported by its label. */
export const YesNo: Story = {
  name: "Yes or No",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("radio", { name: /^Other/ }));
    await expect(args.onChoice).toHaveBeenCalledWith(BeamAnswers.OTHER);
  },
};

/** Other chosen: the box asks for the reader's own words. */
export const OwnWords: Story = {
  name: "Own Words",
  args: { choice: BeamAnswers.OTHER },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByPlaceholderText("In your own words"),
    ).toBeVisible();
  },
};

/** A question of several parts: only the note shows here. */
export const NoteOnly: Story = {
  name: "Note Only",
  args: { options: null },
};
