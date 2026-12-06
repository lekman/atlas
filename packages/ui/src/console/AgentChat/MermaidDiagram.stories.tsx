import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { MermaidDiagram } from "./MermaidDiagram";

const meta = {
  title: "Components/Console/Agent Chat/Mermaid Diagram",
  tags: ["autodocs"],
  component: MermaidDiagram,
  args: {
    code: [
      "flowchart LR",
      "  accTitle: How a depot alert reaches its queue",
      "  gate[Gate sensor] --> rule{Route for the gate?}",
      "  rule -- yes --> new[depot-new]",
      "  rule -- no --> fallback[yard-new]",
      "  new --> desk[Depot desk]",
    ].join("\n"),
  },
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <MermaidDiagram {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof MermaidDiagram>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Wait for Mermaid to load and draw: the first diagram imports it. */
const drawn = (canvasElement: HTMLElement, name: string) =>
  within(canvasElement).findByRole("img", { name }, { timeout: 15000 });

/** A flowchart in the console's colours, drawn through <img>; Show source swaps it for its text. */
export const Flowchart: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const image = await drawn(
      canvasElement,
      "How a depot alert reaches its queue",
    );
    await expect(image).toHaveAttribute(
      "src",
      expect.stringMatching(/^data:image\/svg\+xml;/),
    );
    await expect(canvasElement.querySelector("svg")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Show source" }));
    await expect(canvas.getByText(/flowchart LR/)).toBeVisible();
  },
};

/** A sequence diagram, named by its kind when it has no title. */
export const Sequence: Story = {
  args: {
    code: [
      "sequenceDiagram",
      "  Agent->>Queue: Move the depot alerts",
      "  Queue-->>Agent: 3 alerts moved",
      "  Note right of Queue: depot-old is empty",
    ].join("\n"),
  },
  play: async ({ canvasElement }) => {
    await expect(
      await drawn(canvasElement, "A Mermaid sequence diagram"),
    ).toBeVisible();
  },
};

/** Text Mermaid cannot read stays a code block, with a note that says so. */
export const NotReadable: Story = {
  name: "Not Readable",
  args: { code: "this is not a diagram\n  a --> b" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText(
        "Mermaid could not read this diagram, so it shows as text.",
        undefined,
        { timeout: 15000 },
      ),
    ).toBeVisible();
    await expect(canvas.getByText(/this is not a diagram/)).toBeVisible();
    await expect(canvas.queryByRole("img")).toBeNull();
  },
};

/** A label written as HTML is text under strict security: no element is made from it. */
export const HtmlInALabel: Story = {
  name: "HTML in a Label",
  args: {
    code: [
      "flowchart LR",
      "  accTitle: A label with HTML in it",
      '  a["<img src=x onerror=alert(1)> depot-old"] --> b[depot-new]',
    ].join("\n"),
  },
  play: async ({ canvasElement }) => {
    await expect(
      await drawn(canvasElement, "A label with HTML in it"),
    ).toBeVisible();
    await expect(canvasElement.querySelectorAll("img")).toHaveLength(1);
  },
};
