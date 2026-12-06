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
      '  a["<b onmouseover=alert(1)>depot-old</b>"] --> b[depot-new]',
    ].join("\n"),
  },
  play: async ({ canvasElement }) => {
    await expect(
      await drawn(canvasElement, "A label with HTML in it"),
    ).toBeVisible();
    await expect(canvasElement.querySelectorAll("img")).toHaveLength(1);
  },
};

/** Every image or fetch request to a path with "probe" in it, since the story began. */
const requests: string[] = [];

/** Records requests the page makes, from image sources, fetch and resource timing; returns the undo. */
const watchRequests = () => {
  requests.length = 0;
  const source = Object.getOwnPropertyDescriptor(
    HTMLImageElement.prototype,
    "src",
  );
  Object.defineProperty(HTMLImageElement.prototype, "src", {
    configurable: true,
    get: source?.get,
    set(value: string) {
      if (String(value).includes("probe")) requests.push(String(value));
      source?.set?.call(this, value);
    },
  });
  const fetch = window.fetch;
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes("probe")) requests.push(String(input));
    return fetch(input, init);
  }) as typeof window.fetch;
  const timing = new PerformanceObserver((list) => {
    for (const entry of list.getEntries())
      if (entry.name.includes("probe")) requests.push(entry.name);
  });
  timing.observe({ type: "resource" });
  return () => {
    if (source)
      Object.defineProperty(HTMLImageElement.prototype, "src", source);
    window.fetch = fetch;
    timing.disconnect();
  };
};

/**
 * A node that names an image would make Mermaid load it while it lays the
 * diagram out, before any of the console's protections apply. The block
 * stays text, and no request leaves the page. A safe diagram is drawn
 * after it, so by the time that one shows, Mermaid has had its turn.
 */
export const OutsideImage: Story = {
  name: "Outside Image",
  args: {
    code: [
      "flowchart TD",
      `  gate@{ img: "${location.origin}/probe-gate.png", label: "Gate", w: 60, h: 60 }`,
      "  gate --> queue[depot-new]",
    ].join("\n"),
  },
  beforeEach: watchRequests,
  render: (args) => (
    <ConsoleComponentFrame width={640}>
      <MermaidDiagram {...args} />
      <MermaidDiagram code={meta.args.code} />
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await drawn(canvasElement, "How a depot alert reaches its queue");
    await expect(requests).toEqual([]);
    await expect(
      canvas.getByText(
        "This diagram points outside the page, so it shows as text.",
      ),
    ).toBeVisible();
    await expect(canvas.getByText(/probe-gate\.png/)).toBeVisible();
  },
};
