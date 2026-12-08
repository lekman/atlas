import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { RadarStoryPage } from "../console/stories/RadarStoryPage";
import { storyEvening } from "../console/stories/radar-day";

/**
 * Radar redesigned as the dashboard for the day, for review before any of
 * it ships. The Day area holds the brief with its live progress, the
 * stand-up and the day's haul, which leave the Map; Meetings is a real
 * calendar; Tickets is a board; Finance is the day report's Finance tab.
 * Every name, meeting, ticket and amount is invented.
 */
const meta = {
  title: "Pages/Radar Redesign",
  component: RadarStoryPage,
  parameters: { layout: "fullscreen" },
  args: { width: 1440, height: 900 },
} satisfies Meta<typeof RadarStoryPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mid-morning on a laptop: one task done, the order beside today's meetings, the haul still to come. */
export const DayOnALaptop: Story = {
  name: "Day on a Laptop",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("tab", { name: "Day" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(
      canvas.getByRole("img", { name: /^1 of 4 done/ }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByText("The wrap fills this in at the end of the day."),
    ).toBeInTheDocument();
  },
};

/** The evening: the wrap has run, so the day's haul moves up beside the order. */
export const EveningOnALaptop: Story = {
  name: "Evening on a Laptop",
  args: { day: storyEvening },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/2 tasks done/)).toBeInTheDocument();
  },
};

/** The working week as a calendar; picking a meeting shows its details under the grid. */
export const MeetingsWeek: Story = {
  name: "Meetings, Week",
  args: { area: "meetings" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Week" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: /Cut-over rehearsal/ }),
    );
    await expect(
      canvas.getByRole("heading", { name: "Cut-over rehearsal" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("link", { name: "Join" }),
    ).toBeInTheDocument();
  },
};

/** Tickets from Jira, monday.com and GitHub as a board by where each stands. */
export const TicketsBoard: Story = {
  name: "Tickets Board",
  args: { area: "tickets" },
};

/** The finance pack: figures, forecast, bank, the months and the hours. */
export const Finance: Story = {
  args: { area: "finance" },
};

/** Moving between the areas with the tabs, by click and by the arrow keys. */
export const SwitchAreas: Story = {
  name: "Switch Areas",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("tab", { name: "Tickets" }));
    await expect(
      canvas.getByRole("tabpanel", { name: "Tickets" }),
    ).toBeInTheDocument();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("tab", { name: "Finance" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await userEvent.click(canvas.getByRole("tab", { name: "Day" }));
    await userEvent.click(
      canvas.getByRole("button", { name: "Open calendar" }),
    );
    await expect(canvas.getByRole("tab", { name: "Meetings" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  },
};

/** No finance pack reached Atlas: the Finance tab is left out rather than shown empty. */
export const WithoutFinance: Story = {
  name: "Without Finance",
  args: { withFinance: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("tab", { name: "Finance" })).toBeNull();
  },
};

/** The Day area on a phone: the same areas, stacked in the same order. */
export const DayOnAPhone: Story = {
  name: "Day on a Phone",
  args: { width: 402, height: 874 },
};

/** Today's calendar on a phone, which opens on Day rather than Week. */
export const MeetingsOnAPhone: Story = {
  name: "Meetings on a Phone",
  args: { width: 402, height: 874, area: "meetings" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Day" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
};

/** Finance on a phone: figures two across, charts and tables one under another. */
export const FinanceOnAPhone: Story = {
  name: "Finance on a Phone",
  args: { width: 402, height: 874, area: "finance" },
};
