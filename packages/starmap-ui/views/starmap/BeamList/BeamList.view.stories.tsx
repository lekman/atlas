import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import {
  STORY_BEAMS,
  STORY_NOW,
  STORY_WAITING,
} from "../../stories/storyBeams";
import { StoryTheme } from "../../stories/StoryTheme";
import { Beams } from "../beams";
import { BeamList } from "./BeamList.view";

const meta = {
  title: "Star Map/Beam List",
  component: BeamList,
  tags: ["autodocs"],
  args: {
    beams: Beams.shown(STORY_BEAMS),
    open: null,
    waiting: STORY_WAITING,
    now: STORY_NOW,
    onSelect: fn(),
  },
  decorators: [
    (Story) => (
      <StoryTheme height={260}>
        <div style={{ padding: 12, width: 420 }}>
          <Story />
        </div>
      </StoryTheme>
    ),
  ],
} satisfies Meta<typeof BeamList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Three beams, oldest first, each with its system, task, holding state and wait. */
export const Waiting: Story = {
  play: async ({ canvas, args }) => {
    await expect(
      canvas.getByText(
        "Halcyon Labs · Tenant cut-over · holding · waiting 12m",
      ),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /Schema asks/ }));
    await expect(args.onSelect).toHaveBeenCalledWith("ask:atlas:q-schema");
  },
};

/** The beam in the window shows pressed. */
export const Open: Story = {
  args: { open: "ask:atlas:q-schema" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /Schema asks/ }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

/** Each row has Clear, named for who asks: it reports the beam to take off the list, and picks nothing. */
export const Clear: Story = {
  args: { onClear: fn() },
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Clear Depot planner asks" }),
    );
    await expect(args.onClear).toHaveBeenCalledWith("ask:herdr:depot");
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};

/** Nothing waits, and the last answer went out. */
export const Empty: Story = {
  args: { beams: [], notice: "Sent to Release." },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No agent is waiting on you.")).toBeVisible();
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Sent to Release.",
    );
  },
};
