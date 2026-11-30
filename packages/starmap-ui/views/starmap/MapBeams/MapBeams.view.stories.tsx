import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

import {
  STORY_BEAMS,
  STORY_NOW,
  STORY_WAITING,
} from "../../stories/storyBeams";
import { StoryTheme } from "../../stories/StoryTheme";
import { BeamDesk } from "../beam-desk";
import { MapBeams } from "./MapBeams.view";

const meta = {
  title: "Star Map/Map Beams",
  component: MapBeams,
  tags: ["autodocs"],
  args: {
    feed: {
      beams: STORY_BEAMS,
      now: STORY_NOW,
      pending: null,
      failed: null,
      onSend: fn(async () => true),
      onCopy: fn(async () => true),
    },
    desk: BeamDesk.initial(),
    onDesk: fn(),
    onFollow: fn(),
    waiting: STORY_WAITING,
    still: true,
  },
  // The screen holds the panel's state; here the story does.
  render: (args) => {
    const [desk, setDesk] = useState(args.desk);
    return (
      <StoryTheme height={640}>
        <MapBeams {...args} desk={desk} onDesk={setDesk} />
      </StoryTheme>
    );
  },
} satisfies Meta<typeof MapBeams>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Collapsed, as Beams starts: the pill counts the beams that wait, and the list stays shut. */
export const Collapsed: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", {
        name: /^Show Beams\s*,\s*3 waiting on you$/,
      }),
    ).toHaveTextContent("3");
    await expect(
      canvas.queryByRole("region", { name: "Beam details" }),
    ).toBeNull();
  },
};

/** The list, oldest first: a filled dot for an agent that holds, a hollow one for an aside. */
export const List: Story = {
  args: { desk: { ...BeamDesk.initial(), listOpen: true } },
  play: async ({ canvas }) => {
    const list = within(canvas.getByRole("region", { name: "Beams" }));
    const rows = list.getAllByRole("listitem");
    await expect(rows[0]).toHaveTextContent("Depot planner asks");
    await expect(rows[2]).toHaveTextContent("Schema asks");
    await expect(list.getAllByRole("img", { name: "Holding" })).toHaveLength(2);
    await expect(
      list.getByRole("img", { name: "Still working" }),
    ).toBeVisible();
  },
};

/** A beam with ready answers: choosing one fills the answer box, and Send sends it. The camera follows its ship. */
export const Answer: Story = {
  args: { desk: { ...BeamDesk.initial(), listOpen: true } },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Release asks/ }));
    const window = within(canvas.getByRole("region", { name: "Beam details" }));
    await expect(args.onFollow).toHaveBeenCalledWith("release");
    await expect(
      window.getByRole("link", { name: "https://example.com/runbook" }),
    ).toBeVisible();
    await userEvent.click(window.getByRole("button", { name: "Page tonight" }));
    await expect(window.getByLabelText("Your answer")).toHaveValue(
      "Page tonight",
    );
    await expect(args.feed.onSend).not.toHaveBeenCalled();
    await userEvent.click(window.getByRole("button", { name: "Send" }));
    await expect(args.feed.onSend).toHaveBeenCalledWith(
      "ask:atlas:q-alarms",
      "Page tonight",
    );
  },
};

/** Open comms: ticking it opens the oldest beam by itself, with the list still collapsed. */
export const OpenComms: Story = {
  args: { desk: { ...BeamDesk.initial(), listOpen: true } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "Open comms" }));
    await userEvent.click(canvas.getByRole("button", { name: "Hide Beams" }));
    const window = within(canvas.getByRole("region", { name: "Beam details" }));
    await expect(
      window.getByRole("heading", { name: "Depot planner asks" }),
    ).toBeVisible();
    await expect(window.getByText("1 of 3")).toBeVisible();
    await userEvent.click(
      window.getByRole("button", { name: "Close beam details" }),
    );
    await expect(
      within(canvas.getByRole("region", { name: "Beam details" })).getByRole(
        "heading",
        { name: "Release asks" },
      ),
    ).toBeVisible();
  },
};
