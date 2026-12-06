import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { SvgPicture } from "./SvgPicture";

/** An invented queue chart, with a title for its text alternative. */
const chart = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 90">',
  "  <title>Alerts per queue this week</title>",
  '  <rect x="0" y="10" width="200" height="18" fill="#5b6b8c"/>',
  '  <rect x="0" y="36" width="60" height="18" fill="#9db0b5"/>',
  '  <rect x="0" y="62" width="120" height="18" fill="#cfe3e8"/>',
  "</svg>",
].join("\n");

const meta = {
  title: "Components/Console/Agent Chat/SVG Picture",
  tags: ["autodocs"],
  component: SvgPicture,
  args: { code: chart },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <SvgPicture {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof SvgPicture>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An SVG drawn through <img> from a data URL, named by its title; Show source shows its text. */
export const Chart: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const image = canvas.getByRole("img", {
      name: "Alerts per queue this week",
    });
    await expect(image).toHaveAttribute(
      "src",
      expect.stringMatching(/^data:image\/svg\+xml;charset=utf-8,/),
    );
    await expect(canvasElement.querySelector("svg")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Show source" }));
    await expect(canvas.getByText(/Alerts per queue this week/)).toBeVisible();
  },
};

/** An SVG with a script and an onload handler: drawn as an image, neither runs, and nothing joins the page. */
export const ScriptNeverRuns: Story = {
  name: "Script Never Runs",
  args: {
    code: [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 30" onload="document.title=\'ran\'">',
      "  <title>A grey bar</title>",
      "  <script>document.title = 'ran'</script>",
      '  <rect width="120" height="30" fill="#9db0b5"/>',
      "</svg>",
    ].join("\n"),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const before = document.title;
    const image = canvas.getByRole("img", { name: "A grey bar" });
    await waitFor(() =>
      expect((image as HTMLImageElement).complete).toBe(true),
    );
    await expect(document.title).toBe(before);
    await expect(canvasElement.querySelector("script, svg")).toBeNull();
  },
};

/** An SVG with no title is named as an SVG image with no title, so a screen reader still hears what it is. */
export const NoTitle: Story = {
  name: "No Title",
  args: {
    code: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="20"><rect width="80" height="20" fill="#5b6b8c"/></svg>',
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("img", {
        name: "An SVG image with no title",
      }),
    ).toBeVisible();
  },
};

/** An SVG the browser cannot draw shows as its source, with a note. */
export const Broken: Story = {
  args: { code: "<svg><rect width=10 height=10></svg>" },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText(
        "This SVG did not draw as an image, so it shows as its source.",
      ),
    ).toBeVisible();
  },
};
