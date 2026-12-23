import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MissionsSearch } from "./MissionsSearch";

const meta = {
  title: "Components/Console/Missions List/Search",
  tags: ["autodocs"],
  component: MissionsSearch,
  args: {
    query: "",
    filter: { done: false, waiting: false },
    counts: { done: 2, waiting: 1 },
    view: "list",
    systems: ["kestrel", "meridian"],
    onQuery: fn(),
    onFilter: fn(),
    onFold: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <MissionsSearch {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MissionsSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Typing reports the words; the page keeps them. */
export const Empty: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("searchbox"), "s");
    await expect(args.onQuery).toHaveBeenCalledWith("s");
  },
};

/** "Collapse to systems" folds every system shown. */
export const CollapseToSystems: Story = {
  name: "Collapse to Systems",
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Filter for the task list" }),
    );
    await userEvent.click(
      canvas.getByRole("menuitem", { name: /^Collapse to systems/ }),
    );
    await expect(args.onFold).toHaveBeenCalledWith(
      new Set(["kestrel", "meridian"]),
    );
  },
};

/** Today in the brief's order has no system groups, so the fold actions are off. */
export const FlatToday: Story = {
  name: "Flat Today",
  args: { flat: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Filter for the task list" }),
    );
    await expect(
      canvas.getByRole("menuitem", { name: /^Collapse to systems/ }),
    ).toHaveAttribute("aria-disabled", "true");
  },
};

/** Done tasks shown, with words in the box. */
export const ShowingDone: Story = {
  name: "Showing Done",
  args: { query: "scanner", filter: { done: true, waiting: false } },
};
