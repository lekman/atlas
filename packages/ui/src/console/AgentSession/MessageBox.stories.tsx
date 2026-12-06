import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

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

/** A pasted screenshot goes to onFiles with a name of its own, and nothing is typed. */
export const PasteAnImage: Story = {
  name: "Paste an Image",
  args: { onFiles: fn() },
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole("textbox", {
      name: "A message for Field Laptop",
    });
    const clipboard = new DataTransfer();
    clipboard.items.add(
      new File([new Uint8Array(512)], "image.png", { type: "image/png" }),
    );
    box.focus();
    box.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData: clipboard,
      }),
    );
    await waitFor(() => expect(args.onFiles).toHaveBeenCalledTimes(1));
    const [files] = (args.onFiles as ReturnType<typeof fn>).mock.calls[0] as [
      File[],
    ];
    await expect(files[0]?.name).toMatch(
      /^pasted-\d{4}-\d{2}-\d{2}-\d{6}\.png$/,
    );
    await expect(box).toHaveValue("");
  },
};
