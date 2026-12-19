// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import type React from "react";
import { useState } from "react";
import { expect, userEvent } from "storybook/test";

import { HUD } from "../../stories/StoryTheme";
import type { PlacedLabel } from "../labels";

import { LabelOverlay } from "./LabelOverlay.view";

/** The console theme's ground and text colours, which the app sets on the page. */
const THEME = {
  ...HUD,
  "--map-ground": "#060a12",
  "--text": "#d7e0f0",
  "--secondary": "#a9b6ce",
  "--face-label": '"IBM Plex Mono", ui-monospace, Menlo, monospace',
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
        text: "Before the retry window closes in production, Kestrel Freight adds a dead-letter queue to the invoice pipeline and gets sign-off from the risk owner on the replay order",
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

/** A system, a planet and a task named, each with its real term underneath, at full strength, the task's long title wrapped to three lines; a label fades only as the camera leaves its reach. */
export const ThreeKinds: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll(".starmap-label")).toHaveLength(
      3,
    );
    await expect(canvasElement.textContent).toContain("planet · workstream");
    // A long title wraps within 240 px and stops at three lines.
    const title = canvasElement.querySelector(
      ".starmap-label-task .starmap-label-title",
    )!;
    const lineHeight = Number.parseFloat(getComputedStyle(title).lineHeight);
    await expect(title.getBoundingClientRect().width).toBeLessThanOrEqual(240);
    await expect(title.getBoundingClientRect().height).toBeLessThanOrEqual(
      lineHeight * 3 + 1,
    );
  },
};

/** A system, and a ship whose agent has the same id, as a deployment may name a client's main session after the client; and another system before them. */
const SHARED: Readonly<Record<"other" | "system" | "ship", PlacedLabel>> = {
  other: {
    id: "kestrel",
    kind: "system",
    text: "Kestrel Freight",
    detail: "system · client",
    x: 40,
    y: 40,
    opacity: 1,
  },
  system: {
    id: "halcyon",
    kind: "system",
    text: "Halcyon Labs",
    detail: "system · client",
    x: 120,
    y: 80,
    opacity: 1,
  },
  ship: {
    id: "halcyon",
    kind: "ship",
    text: "Halcyon main session",
    detail: "ship · agent",
    x: 300,
    y: 200,
    opacity: 1,
  },
};

/** Frames as the camera follows the ship: the other system turns off screen and on again, and the ship comes into reach and leaves it. */
const FRAMES: readonly (readonly PlacedLabel[])[] = [
  [SHARED.other, SHARED.system, SHARED.ship],
  [SHARED.system],
  [SHARED.other, { ...SHARED.system, x: 140 }, SHARED.ship],
  [{ ...SHARED.system, x: 160 }, SHARED.ship],
  [SHARED.other, SHARED.system],
];

/** Steps the overlay through `FRAMES`, one frame for each press of Next frame. */
function Frames() {
  const [frame, setFrame] = useState(0);
  return (
    <>
      <button
        type="button"
        onClick={() => setFrame((n) => (n + 1) % FRAMES.length)}
      >
        Next frame
      </button>
      <LabelOverlay labels={FRAMES[frame]!} />
    </>
  );
}

/** A ship and a system that share an id each keep one label, and the ship's goes when it leaves reach, however often the frames change: no label is left behind on the screen. */
export const SharedIds: Story = {
  render: () => <Frames />,
  play: async ({ canvas, canvasElement }) => {
    const next = canvas.getByRole("button", { name: "Next frame" });
    for (let i = 0; i < FRAMES.length * 3; i++) {
      await userEvent.click(next);
      const shown = FRAMES[(i + 1) % FRAMES.length]!;
      const labels = [...canvasElement.querySelectorAll(".starmap-label")];
      const halcyon = labels.filter(
        (l) =>
          l.classList.contains("starmap-label-system") &&
          l.textContent?.includes("Halcyon Labs"),
      );
      await expect(halcyon).toHaveLength(1);
      await expect(labels).toHaveLength(shown.length);
    }
  },
};
