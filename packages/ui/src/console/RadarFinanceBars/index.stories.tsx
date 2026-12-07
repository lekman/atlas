import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { ConsoleComponentFrame } from "../stories/ConsoleComponentFrame";
import { storyFinance } from "../stories/radar-day";
import { RadarFinanceBars } from ".";

const meta = {
  title: "Components/Radar Redesign/Finance Bars",
  tags: ["autodocs"],
  component: RadarFinanceBars,
  args: {
    title: "Profit per month",
    months: storyFinance.profitByMonth,
    unit: "£",
  },
  render: (args) => (
    <ConsoleComponentFrame width={520}>
      <RadarFinanceBars {...args} />
    </ConsoleComponentFrame>
  ),
} satisfies Meta<typeof RadarFinanceBars>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A loss in February hangs below the zero line, outlined. */
export const WithALoss: Story = {};

/** The bank balance, all above zero. */
export const BankBalance: Story = {
  args: { title: "Bank balance by month", months: storyFinance.bankByMonth },
};

/** On a phone the amounts under the bars are hidden, and Amounts by month opens them, February's loss with them. */
export const OnAPhone: Story = {
  render: (args) => (
    <ConsoleComponentFrame width={402}>
      <div className="console-radar-dashboard">
        <RadarFinanceBars {...args} />
      </div>
    </ConsoleComponentFrame>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText("Amounts by month"));
    await expect(
      canvas.getByRole("row", { name: /Feb 2026/ }),
    ).toHaveTextContent("−£1,400");
  },
};
