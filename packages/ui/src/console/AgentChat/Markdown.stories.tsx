import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { Markdown } from "./Markdown";

const meta = {
  title: "Components/Console/Agent Chat/Markdown",
  tags: ["autodocs"],
  component: Markdown,
  args: {
    text: [
      "## Depot alerts",
      "",
      "Three alerts **still** read from `depot-old`:",
      "",
      "1. Gate 1 arrivals",
      "2. Gate 2 departures",
      "   - with the late-shift rule",
      "3. Yard overflow",
      "",
      "| Alert | Queue | Fires |",
      "| --- | --- | ---: |",
      "| Gate 1 | depot-old | 12 |",
      "| Gate 2 | depot-old | 7 |",
      "",
      "> The overflow alert waits on the yard move.",
      "",
      "```bash",
      'alerts move --queue depot-old --to depot-new # "dry run" first',
      "```",
      "",
      "See the [queue guide](https://example.com/queues).",
    ].join("\n"),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <Markdown {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof Markdown>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Headings, a nested list, a table, a quote, code and a link, as an agent writes them. */
export const Message: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("heading", { name: "Depot alerts" }),
    ).toBeVisible();
    await expect(canvas.getByRole("table")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "queue guide" }),
    ).toHaveAttribute("rel", "noreferrer noopener");
    await expect(
      canvas.getByText("depot-old", { selector: "p code" }),
    ).toBeVisible();
  },
};

/** HTML in a transcript is shown as text: no element is made from it, and an image is only a link. */
export const HtmlAsText: Story = {
  name: "HTML as Text",
  args: {
    text: 'Use <b>bold</b> here. <img src="https://example.com/x.png" alt="x">\n\n![Queue chart](https://example.com/chart.png)',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector("b")).toBeNull();
    await expect(canvasElement.querySelector("img")).toBeNull();
    await expect(canvas.getByText(/<b>bold<\/b>/)).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Queue chart" }),
    ).toBeVisible();
  },
};
