import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { RadarSection } from "./RadarSection";
import {
  consoleArgTypes,
  fromConsole,
  StoryConsole,
} from "./stories/StoryConsole";

const meta = {
  title: "Components/Console App/Radar Section",
  tags: ["autodocs"],
  component: RadarSection,
  args: fromConsole,
  argTypes: consoleArgTypes,
  render: () => (
    <StoryConsole section="radar">
      {(state) => <RadarSection state={state} />}
    </StoryConsole>
  ),
} satisfies Meta<typeof RadarSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Radar opens on the day: the brief's order against the worklist, and today's agenda beside it. */
export const Day: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("tab", { name: "Day", selected: true }),
    ).toBeVisible();
    await expect(
      await canvas.findByText("Draft the lab rota", {}, { timeout: 5000 }),
    ).toBeVisible();
    await expect(canvas.queryByRole("tab", { name: "Finance" })).toBeNull();
  },
};

/** The week's meetings: here only the worklist's, since the page has no calendar connector. */
export const Meetings: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("tab", { name: "Meetings" }));
    // The calendar merges after the feeds answer, which a busy CI machine can take over a second to do.
    await expect(
      await canvas.findByRole(
        "button",
        { name: /Halcyon weekly sync/ },
        { timeout: 5000 },
      ),
    ).toBeVisible();
  },
};

/** With an invented finance pack on this machine, Finance shows Admin's figures as written. */
export const Finance: Story = {
  render: () => (
    <StoryConsole
      section="radar"
      tools={{
        "host:dashboard/admin_pack": () => ({
          structuredContent: {
            fetchedFor: "2026-10-19",
            pack: {
              date: "2026-10-19",
              profitUnit: "£",
              tiles: [{ k: "In the bank", v: "£12,500", s: "2 accounts" }],
              movements: [
                {
                  date: "2026-10-18",
                  what: "Payment from Halcyon Labs",
                  amount: "+£2,400",
                },
              ],
              forecast: {
                title: "October forecast",
                note: "",
                rows: [
                  {
                    client: "Halcyon Labs",
                    loggedHours: 30,
                    estimateHours: 20,
                    amount: "£3,750",
                  },
                ],
              },
              bank: {
                total: "£12,500",
                accounts: [{ name: "Current account", amount: "£12,500" }],
              },
              equity: { checkPassed: true },
            },
          },
        }),
      }}
    >
      {(state) => <RadarSection state={state} />}
    </StoryConsole>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("tab", { name: "Finance" }, { timeout: 5000 }),
    );
    await expect(await canvas.findByText("October forecast")).toBeVisible();
  },
};
