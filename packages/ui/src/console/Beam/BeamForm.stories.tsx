// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { supportAsk } from "../../sidebar/stories/asks";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { BeamForm } from "./BeamForm";

const meta = {
  title: "Components/Console/Beam/Form",
  tags: ["autodocs"],
  component: BeamForm,
  args: {
    item: supportAsk,
    ask: "Name Kestrel's support system and whether it has an API",
    from: "Halcyon",
    pending: false,
    failed: null,
    onSend: fn(),
    onDismiss: fn(),
    onCopy: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <BeamForm {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof BeamForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Send waits for a choice, then sends it with the note. */
export const Options: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("radio", { name: /^Hold until/ }));
    await userEvent.type(canvas.getByRole("textbox"), "Until April");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith({
      choice: "Hold until the pilot sends",
      text: "Until April",
    });
  },
};

/** A question of several parts: each answered by its question text. */
export const Parts: Story = {
  args: {
    item: {
      kind: "atlas",
      id: "q-9",
      worker: "Halcyon",
      ask: "Two things about the depot review",
      parts: [
        {
          question: "Which day suits the depot review?",
          header: "Day",
          options: [
            { label: "Monday", recommended: true },
            { label: "Friday" },
          ],
        },
        {
          question: "Which depot first?",
          options: [{ label: "North" }, { label: "South" }],
        },
      ],
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("radio", { name: /^Monday \(Recommended\)/ }),
    );
    const others = canvas.getAllByRole("radio", { name: /^Other/ });
    await userEvent.click(others[1]!);
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Your words for part 2" }),
      "East",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(args.onSend).toHaveBeenCalledWith({
      answers: {
        "Which day suits the depot review?": "Monday",
        "Which depot first?": "East",
      },
    });
  },
};

/** An answer on its way: the choices wait. */
export const Pending: Story = { args: { pending: true } };
