import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { PullRequestCards } from "../pull-request-cards";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyFinder } from "../stories/pull-requests";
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

/** An SVG written straight into a message, not in a fenced block, stays text: only a fenced `svg` block draws, and then as an image. */
export const RawSvgAsText: Story = {
  name: "Raw SVG as Text",
  args: {
    text: 'Before: <svg onload="alert(1)"><circle r="4"/></svg>\n\n```svg\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 10"><title>A grey bar</title><rect width="40" height="10" fill="#9db0b5"/></svg>\n```',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector("svg")).toBeNull();
    await expect(canvas.getByText(/<svg onload=/)).toBeVisible();
    await expect(
      canvas.getByRole("img", { name: "A grey bar" }),
    ).toHaveAttribute("src", expect.stringMatching(/^data:image\/svg\+xml;/));
  },
};

/** A fenced Mermaid block draws as a diagram, once Mermaid has loaded. */
export const MermaidBlock: Story = {
  name: "Mermaid Block",
  args: {
    text: [
      "The depot alerts move like this:",
      "",
      "```mermaid",
      "flowchart LR",
      "  accTitle: Depot alerts move to the new queue",
      "  old[depot-old] --> check{Gate route?}",
      "  check -- yes --> new[depot-new]",
      "  check -- no --> yard[yard-new]",
      "```",
    ].join("\n"),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole(
        "img",
        { name: "Depot alerts move to the new queue" },
        { timeout: 15000 },
      ),
    ).toBeVisible();
    await expect(canvasElement.querySelector("svg")).toBeNull();
  },
};

/**
 * A message closing on a To do list that names pull requests: one in plain
 * text and one in a code span become links with cards, and the one inside
 * a code block stays code.
 */
export const WithPullRequests: Story = {
  name: "With Pull Requests",
  args: {
    text: [
      "**To do**",
      "1. Approve yard-api#12 once its checks pass.",
      "2. Check `route-planner#482` landed.",
      "",
      "```bash",
      "gh pr view yard-api#12",
      "```",
    ].join("\n"),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <PullRequestCards.Provider value={storyFinder}>
        <Markdown {...args} />
      </PullRequestCards.Provider>
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("link", { name: "yard-api#12" }),
    ).toBeVisible();
    await expect(
      await canvas.findByRole("link", { name: "route-planner#482" }),
    ).toBeVisible();
    await expect(canvas.getAllByRole("link")).toHaveLength(2);
  },
};
