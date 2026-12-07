/** An invented finance pack for the redesigned Radar's stories. Every amount is made up. */
import type { MonthAmount, MonthHours, RadarFinance } from "../radar-day";

const months = [
  "2025-04",
  "2025-05",
  "2025-06",
  "2025-07",
  "2025-08",
  "2025-09",
  "2025-10",
  "2025-11",
  "2025-12",
  "2026-01",
  "2026-02",
  "2026-03",
];
const bank = [
  24100, 26800, 25300, 27900, 29400, 28100, 31200, 35800, 33100, 38900, 36400,
  42750,
];
const profit = [
  4200, 5100, 3900, 6300, 2800, 4700, 6100, 7400, 2300, 8200, -1400, 5300,
];
const byMonth = (amounts: number[]): MonthAmount[] =>
  months.map((month, i) => ({ month, amount: amounts[i] ?? 0 }));

const hours: MonthHours[] = [
  {
    month: "2025-10",
    hours: { "Halcyon Labs": 70, "Kestrel Freight": 36, "Meridian Bank": 28 },
  },
  {
    month: "2025-11",
    hours: {
      "Halcyon Labs": 74,
      "Kestrel Freight": 40,
      "Larchwood Studio": 10,
      "Meridian Bank": 30,
    },
  },
  {
    month: "2025-12",
    hours: {
      "Halcyon Labs": 52,
      "Kestrel Freight": 22,
      "Larchwood Studio": 8,
      "Meridian Bank": 18,
    },
  },
  {
    month: "2026-01",
    hours: {
      "Halcyon Labs": 72,
      "Kestrel Freight": 40,
      "Larchwood Studio": 18,
      "Meridian Bank": 30,
    },
  },
  {
    month: "2026-02",
    hours: {
      "Halcyon Labs": 64,
      "Kestrel Freight": 31,
      "Larchwood Studio": 22,
      "Meridian Bank": 26,
    },
  },
  {
    month: "2026-03",
    hours: {
      "Halcyon Labs": 46,
      "Kestrel Freight": 28,
      "Larchwood Studio": 12,
      "Meridian Bank": 24,
    },
  },
];

/** A year of a small consultancy, with a quiet February, as Admin writes it. */
export const storyFinance: RadarFinance = {
  date: "2026-03-12",
  unit: "£",
  tiles: [
    { label: "Invoiced in March", value: "£18,400", note: "4 invoices" },
    { label: "Unpaid", value: "£9,200", note: "2 due by 28 Mar" },
    {
      label: "Forecast for March",
      value: "£31,600",
      note: "Logged and estimated hours",
    },
    { label: "In the bank", value: "£42,750", note: "3 accounts" },
  ],
  movements: [
    {
      date: "2026-03-11",
      what: "Payment from Kestrel Freight",
      amount: "+£6,400",
    },
    { date: "2026-03-10", what: "Office rent", amount: "−£1,150" },
    { date: "2026-03-09", what: "Cloud hosting", amount: "−£312" },
    {
      date: "2026-03-06",
      what: "Payment from Meridian Bank",
      amount: "+£4,800",
    },
    { date: "2026-03-05", what: "Accountant", amount: "−£420" },
  ],
  movementsNote: "The last seven days",
  forecast: {
    title: "March forecast",
    note: "Hours logged so far and estimated to the month's end.",
    rows: [
      { client: "Halcyon Labs", logged: 46, estimated: 34, amount: "£12,000" },
      {
        client: "Kestrel Freight",
        logged: 28,
        estimated: 22,
        amount: "£7,500",
      },
      {
        client: "Larchwood Studio",
        logged: 12,
        estimated: 20,
        amount: "£4,800",
      },
      { client: "Meridian Bank", logged: 24, estimated: 24, amount: "£7,300" },
    ],
  },
  bank: {
    total: "£42,750",
    accounts: [
      { name: "Current account", amount: "£18,750" },
      { name: "Tax reserve", amount: "£16,000" },
      { name: "Savings", amount: "£8,000" },
    ],
  },
  bankByMonth: byMonth(bank),
  profitByMonth: byMonth(profit),
  hoursByMonth: hours,
  newerUnreadable: false,
  warning: "Cash after tax is short of the payment due on 1 April.",
};
