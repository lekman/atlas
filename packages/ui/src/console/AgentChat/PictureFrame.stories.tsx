import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { FencedPictures } from "../fenced-pictures";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { PictureFrame } from "./PictureFrame";

/** A small invented chart: two bars for two queues. */
const bars =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><title>Alerts on depot-old and depot-new</title><rect y="4" width="90" height="12" fill="#5b6b8c"/><rect y="24" width="30" height="12" fill="#9db0b5"/></svg>';

const meta = {
  title: "Components/Console/Agent Chat/Picture Frame",
  tags: ["autodocs"],
  component: PictureFrame,
  args: {
    kind: "SVG image",
    code: bars,
    language: "xml",
    children: (
      <img
        className="console-chat-picture-image"
        src={FencedPictures.dataUrl(bars)}
        alt="Alerts on depot-old and depot-new"
        width={120}
        height={40}
      />
    ),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <PictureFrame {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof PictureFrame>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The picture with what it is above it; Show source swaps it for its text, and Show picture swaps it back. */
export const SourceToggle: Story = {
  name: "Source Toggle",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("img")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Show source" }));
    await expect(canvas.queryByRole("img")).toBeNull();
    await expect(canvas.getByText(/viewBox/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Show picture" }));
    await expect(canvas.getByRole("img")).toBeVisible();
  },
};
