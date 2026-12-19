// biome-ignore-all lint/suspicious/noTemplateCurlyInString: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { CodeBlock } from "./CodeBlock";

const meta = {
  title: "Components/Console/Agent Chat/Code Block",
  tags: ["autodocs"],
  component: CodeBlock,
  args: {
    language: "ts",
    code: [
      "// Route gate 4 to the new queue",
      'const queue = "yard-new";',
      "export function route(gate: number): string {",
      "  return gate === 4 ? queue : `yard-${gate}`;",
      "}",
    ].join("\n"),
  },
  render: (args) => (
    <ConsoleComponentFrame width={560}>
      <CodeBlock {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof CodeBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

/** TypeScript with syntax colours: keywords, strings and the comment each in their own token colour. */
export const TypeScript: Story = {
  play: async ({ canvasElement }) => {
    const keyword = canvasElement.querySelector(".hljs-keyword");
    await expect(keyword).toHaveTextContent("const");
  },
};

/** A language the chat does not colour stays plain text, every character kept. */
export const UnknownLanguage: Story = {
  name: "Unknown Language",
  args: { language: "cobol", code: "PERFORM ROUTE-GATE VARYING G FROM 1 BY 1" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".hljs-keyword")).toBeNull();
    await expect(
      within(canvasElement).getByText(/PERFORM ROUTE-GATE/),
    ).toBeVisible();
  },
};

/** Markup in code is shown as text, never run: the script tag is only words. */
export const MarkupStaysText: Story = {
  name: "Markup Stays Text",
  args: { language: "html", code: '<script>alert("yard")</script>' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("script")).toBeNull();
    await expect(canvasElement.querySelector("pre")).toHaveTextContent(
      '<script>alert("yard")</script>',
    );
  },
};
