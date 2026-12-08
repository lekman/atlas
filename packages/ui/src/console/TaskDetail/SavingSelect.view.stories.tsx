import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { SavingSelect } from "./SavingSelect.view";

const meta = {
  title: "Components/Console/Task Detail Parts/Saving Select",
  tags: ["autodocs"],
  component: SavingSelect,
  args: {
    label: "Effort",
    value: "M",
    options: ["S", "M", "L"].map((v) => ({ value: v, label: v })),
    tone: () => "set",
    onSave: fn(async (): Promise<string | null> => null),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <SavingSelect {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof SavingSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A choice is saved, and the dropdown reports it. */
export const Saves: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Effort" }),
      "L",
    );
    await expect(args.onSave).toHaveBeenCalledWith("L");
  },
};

/** A save that fails goes back to the saved value and says why. */
export const Fails: Story = {
  args: { onSave: fn(async () => "The task database is offline") },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Effort" }),
      "S",
    );
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "The task database is offline",
    );
  },
};

/** A save that throws still ends: the dropdown comes back and says why. */
export const Throws: Story = {
  args: {
    onSave: fn(async (): Promise<string | null> => {
      throw new Error("The host did not answer");
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Effort" });
    await userEvent.selectOptions(select, "S");
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "The host did not answer",
    );
    await expect(select).toBeEnabled();
  },
};

// A save that throws an error with no message still says the change was not
// saved, so the field never returns to its old value without a word.
export const ThrowsWithoutMessage: Story = {
  args: {
    onSave: fn(async (): Promise<string | null> => {
      // biome-ignore lint/suspicious/useErrorMessage: this story is about an error with no message
      throw new Error();
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Effort" });
    await userEvent.selectOptions(select, "S");
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "The change was not saved",
    );
    await expect(select).toBeEnabled();
  },
};
