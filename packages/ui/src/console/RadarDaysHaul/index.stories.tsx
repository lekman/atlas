// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { Meta, StoryObj } from "@storybook/react-vite";

import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyClientName, storyEvening } from "../stories/radar-day";
import { RadarDaysHaul } from ".";

/** Storage for one story, so a story never reads what another kept. */
const kept = (open: boolean) => {
  const values = new Map([["atlas.console.haulDetails", open ? "open" : ""]]);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
};

const live = {
  done: [
    {
      ref: "db:31",
      title: "Cut the depots over to the new scanner API",
      customer: "kestrel",
      doneOn: "2026-03-12",
      value: "high",
      pullRequests: ["kestrel/depots#41"],
    },
    {
      ref: "db:32",
      title: "Write the consent screen copy",
      customer: "halcyon",
      doneOn: "2026-03-12",
      value: "medium",
    },
  ],
  xp: 5,
  pullRequests: 1,
  questions: 3,
};

const meta = {
  title: "Components/Radar Redesign/Days Haul",
  tags: ["autodocs"],
  component: RadarDaysHaul,
  args: {
    wrap: storyEvening.wrap!,
    clientName: storyClientName,
    storage: kept(false),
  },
  render: (args) => (
    <ConsoleComponentFrame width={480}>
      <RadarDaysHaul {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarDaysHaul>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The wrap with its list closed, as it first shows: the heading and the sums, and the button to open the rest. */
export const AfterTheWrap: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: "Expand details" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(
      canvas.getByRole("heading", { name: "Day's haul" }),
    ).toBeVisible();
    await expect(canvas.getByText("Tomorrow")).not.toBeVisible();
  },
};

/** The wrap opened: done, moved and held tasks, the promise and tomorrow. The button now closes it. */
export const AfterTheWrapOpen: Story = {
  name: "After the Wrap, Open",
  args: { storage: kept(true) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: "Collapse details" });
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const list = canvasElement.querySelector(
      `#${CSS.escape(toggle.getAttribute("aria-controls") ?? "")}`,
    );
    await expect(list).toBeVisible();
    await expect(canvas.getByText("Tomorrow")).toBeVisible();
  },
};

/** Opening and closing by keyboard, with the choice written to storage each time. */
export const OpenedByKeyboard: Story = {
  name: "Opened by Keyboard",
  args: { storage: kept(false) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("button", { name: "Expand details" }).focus();
    await userEvent.keyboard("{Enter}");
    await expect(
      canvas.getByRole("button", { name: "Collapse details" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(args.storage?.getItem("atlas.console.haulDetails")).toBe(
      "open",
    );
    await userEvent.keyboard(" ");
    await expect(
      canvas.getByRole("button", { name: "Expand details" }),
    ).toHaveAttribute("aria-expanded", "false");
    await expect(args.storage?.getItem("atlas.console.haulDetails")).toBe(
      "closed",
    );
  },
};

/** Before the wrap runs and with no log, the area says when it fills in; there is no list, so no button. */
export const BeforeTheWrap: Story = {
  args: { wrap: null },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button")).toBeNull();
  },
};

/** During the day: the work closed, its XP and pull requests, and the answered questions on their own line without XP. */
export const DuringTheDay: Story = {
  name: "During the Day",
  args: { wrap: null, live },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText("2 tasks closed · 5 XP · 1 pull request linked"),
    ).toBeVisible();
    await expect(canvas.getByText("3 questions answered")).toBeVisible();
    await expect(
      canvas.getByText("Cut the depots over to the new scanner API"),
    ).not.toBeVisible();
  },
};

/** During the day on a phone, 390 px wide: the button stays on the heading's line and does not push it. */
export const DuringTheDayOnAPhone: Story = {
  name: "During the Day on a Phone",
  args: { wrap: null, live },
  render: (args) => (
    <ConsoleComponentFrame width={390}>
      <RadarDaysHaul {...args} />
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = canvas.getByRole("heading", { name: "Day's haul" });
    const toggle = canvas.getByRole("button", { name: "Expand details" });
    const top = (element: Element) => element.getBoundingClientRect().top;
    const bottom = (element: Element) => element.getBoundingClientRect().bottom;
    await expect(top(toggle)).toBeLessThan(bottom(heading));
    await expect(toggle.getBoundingClientRect().height).toBeLessThan(40);
  },
};

/** Nothing closed yet today: the counter starts at nought, and no questions line shows. */
export const NothingYet: Story = {
  name: "Nothing Yet",
  args: {
    wrap: null,
    live: { done: [], xp: 0, pullRequests: 0, questions: 0 },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByText(/questions? answered/),
    ).toBeNull();
  },
};
