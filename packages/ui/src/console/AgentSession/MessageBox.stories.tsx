import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MessageBox, type MessageBoxProps } from "./MessageBox";

/** The box with its text held in the story, as the send box holds it. */
function Holding(props: MessageBoxProps) {
  const [text, setText] = useState(props.text);
  return (
    <div className="console-session-line">
      <MessageBox {...props} text={text} onText={setText} />
    </div>
  );
}

const meta = {
  title: "Components/Console/Agent Session/Message Box",
  tags: ["autodocs"],
  component: MessageBox,
  args: {
    id: "message-box",
    agentName: "Field Laptop",
    text: "",
    onText: fn(),
    onSlash: fn(),
    onEnter: fn(),
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <Holding {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MessageBox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Enter asks to send; / in the empty box asks for the slash menu in place of being typed. */
export const Keys: Story = {
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole("textbox", {
      name: "A message for Field Laptop",
    });
    await userEvent.type(box, "/");
    await expect(args.onSlash).toHaveBeenCalledTimes(1);
    await expect(box).toHaveValue("");
    await userEvent.type(box, "Check the yard{Enter}");
    await expect(args.onEnter).toHaveBeenCalledTimes(1);
    await expect(box).toHaveValue("Check the yard");
  },
};
