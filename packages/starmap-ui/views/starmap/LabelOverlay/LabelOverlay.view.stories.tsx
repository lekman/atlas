import type { Meta, StoryObj } from "@storybook/react-vite";
import type React from "react";
import { expect } from "storybook/test";

import { LabelOverlay } from "./LabelOverlay.view";

/** The console theme's ground and text colours, which the app sets on the page. */
const THEME = {
  "--map-ground": "#060a12",
  "--text": "#d7e0f0",
  "--secondary": "#a9b6ce",
  background: "#060a12",
} as React.CSSProperties;

const meta = {
  title: "Star Map/Label Overlay",
  component: LabelOverlay,
  tags: ["autodocs"],
  args: {
    labels: [
      {
        id: "s",
        kind: "system",
        text: "Halcyon Labs",
        detail: "system · client",
        x: 120,
        y: 80,
        opacity: 1,
      },
      {
        id: "p",
        kind: "planet",
        text: "Billing",
        detail: "planet · workstream",
        x: 260,
        y: 180,
        opacity: 1,
      },
      {
        id: "t",
        kind: "task",
        text: "Retry failed invoices",
        detail: "asteroid · task",
        x: 300,
        y: 240,
        opacity: 1,
      },
    ],
  },
  decorators: [
    (Story) => (
      <div
        style={{
          position: "relative",
          width: 640,
          height: 320,
          ...THEME,
        }}
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LabelOverlay>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A system, a planet and a task named, each with its real term underneath, at full strength; a label fades only as the camera leaves its reach. */
export const ThreeKinds: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll(".starmap-label")).toHaveLength(
      3,
    );
    await expect(canvasElement.textContent).toContain("planet · workstream");
  },
};
