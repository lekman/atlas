// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import { exampleClients, STORY_NOW } from "../../sidebar/stories/examples";
import { OPERATOR, waitingItems } from "../../sidebar/stories/waiting";
import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { BeamList } from "./BeamList";
import type { BeamRow } from "./types";

const rows: BeamRow[] = waitingItems.map((item) => ({
  item,
  client: item.customer ?? null,
}));

const meta = {
  title: "Components/Console/Beam/List",
  tags: ["autodocs"],
  component: BeamList,
  args: {
    rows,
    operator: OPERATOR,
    systemName: (key: string) =>
      exampleClients.find((client) => client.key === key)?.name ?? key,
    clientOrder: exampleClients.map((client) => client.key),
    scope: null,
    selectedKey: null,
    onSelect: fn(),
    onQuery: fn(),
    onShowAnswered: fn(),
    now: STORY_NOW,
  },
  render: (args) => (
    <ConsoleComponentFrame>
      <BeamList {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof BeamList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The asks by system, oldest first, with the asks that name no system under Other. */
export const Asks: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("region", { name: "Other" })).toBeVisible();
    await userEvent.click(canvas.getByText(/Approve the cut-over window/));
    await expect(args.onSelect).toHaveBeenCalledWith(waitingItems[0]);
  },
};

/** Before the host answered. */
export const Reading: Story = { args: { rows: null } };

/** Nothing waits on the operator. */
export const Empty: Story = { args: { rows: [] } };

/** The search hides every ask, and says how many. */
export const NoMatch: Story = {
  name: "No Match",
  args: { query: "nothing like this" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No ask matches.")).toBeVisible();
    await expect(
      canvas.getByText("3 hidden by the search or the filter"),
    ).toBeVisible();
  },
};

/** An answered ask, shown by the filter with what happened to the answer, and a source that could not be read. */
export const Answered: Story = {
  args: {
    showAnswered: true,
    answered: (item) => (item.kind === "commander" ? "Sent" : null),
    notes: ["Commander could not be read."],
  },
};

/** A client keyed "other" and the asks that name no client stay two groups. */
export const OtherKey: Story = {
  name: "Other Key",
  args: {
    rows: [
      { item: waitingItems[1]!, client: "other" },
      { item: waitingItems[2]!, client: null },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("region", { name: "other" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Other" })).toBeVisible();
  },
};
