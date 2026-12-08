import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { BeamSearch } from "./BeamSearch";

const meta = {
  title: "Components/Console/Beam/Search",
  tags: ["autodocs"],
  component: BeamSearch,
  args: {
    query: "",
    answered: 2,
    showAnswered: false,
    onQuery: fn(),
    onShowAnswered: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <BeamSearch {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof BeamSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Typing reports the words; the page keeps them. */
export const Empty: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("searchbox"), "d");
    await expect(args.onQuery).toHaveBeenCalledWith("d");
  },
};

/** The filter menu turns answered asks on. */
export const ShowAnswered: Story = {
  name: "Show Answered",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Filter for the asks" }),
    );
    await userEvent.click(
      canvas.getByRole("menuitemcheckbox", { name: /^Show answered \(2\)/ }),
    );
    await expect(args.onShowAnswered).toHaveBeenCalledWith(true);
  },
};

/** Words in the box. */
export const Searching: Story = { args: { query: "depot" } };
